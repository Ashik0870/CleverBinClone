import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { db } from "./db";
import { 
  activities, chapters, insertActivitySchema, insertChapterSchema, insertInstituteSchema, 
  insertPaperQuestionSchema, insertPaperTemplateSchema, insertQuestionPaperSchema, 
  insertQuestionSchema, insertSubjectSchema, insertTopicSchema, insertUserSchema, 
  institutes, paperQuestions, paperTemplates, questionPapers, questions, subjects, 
  topics, USER_ROLES, users, PAPER_STATUS
} from "@shared/schema";
import { and, desc, eq, inArray, count, sql } from "drizzle-orm";
import { configureAuth, hashPassword, requireAuth, requireInstituteAccess, requireRole } from "./auth";
import passport from "passport";
import { z } from "zod";
import puppeteer from "puppeteer";
import fs from "fs";
import path from "path";
import { nanoid } from "nanoid";
import { studentRouter } from "./student-routes";
import { analyticsRouter } from "./analytics-routes";
import { authRouter } from "./auth-routes";
import { facultyRouter } from "./faculty-routes";
import { notificationRouter } from "./notification-routes";
import bcrypt from "bcrypt";

// Helper function to log activity
async function logActivity(userId: number, instituteId: number, action: string, details?: any) {
  try {
    await db.insert(activities).values({
      userId,
      instituteId,
      action,
      details
    });
  } catch (error) {
    console.error("Error logging activity:", error);
  }
}

// Analytics routes function (restore the missing function)
function setupDashboardAndAnalyticsRoutes(app: Express) {
  // Dashboard route with institute-specific data
  app.get("/api/dashboard", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req, res) => {
    try {
      const user = req.user as any;
      let instituteFilter = {};
      
      if (user.role !== USER_ROLES.SUPER_ADMIN) {
        instituteFilter = { instituteId: user.instituteId };
      }
      
      // Get basic counts
      const subjectCount = await db.select({ count: sql<number>`count(*)` }).from(subjects).where(user.role === USER_ROLES.SUPER_ADMIN ? undefined : eq(subjects.instituteId, user.instituteId));
      const questionCount = await db.select({ count: sql<number>`count(*)` }).from(questions);
      const paperCount = await db.select({ count: sql<number>`count(*)` }).from(questionPapers).where(user.role === USER_ROLES.SUPER_ADMIN ? undefined : eq(questionPapers.instituteId, user.instituteId));
      
      res.json({
        counts: {
          subjects: subjectCount[0]?.count || 0,
          questions: questionCount[0]?.count || 0,
          papers: paperCount[0]?.count || 0
        }
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      res.status(500).json({ message: "Error fetching dashboard data" });
    }
  });

  // Analytics route
  app.get("/api/analytics/dashboard", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
    try {
      const user = req.user as any;
      const instituteId = user.role === USER_ROLES.SUPER_ADMIN ? null : user.instituteId;
      
      // Mock analytics data for now
      res.json({
        questionDistribution: {
          byType: [
            { type: 'MCQ', count: 150 },
            { type: 'Short Answer', count: 75 },
            { type: 'Long Answer', count: 25 }
          ],
          byDifficulty: [
            { difficulty: 'Easy', count: 100 },
            { difficulty: 'Medium', count: 100 },
            { difficulty: 'Hard', count: 50 }
          ]
        },
        trendsOverTime: {
          papers: [],
          questions: []
        },
        topSubjects: [],
        activeUsers: []
      });
    } catch (error) {
      console.error("Error fetching analytics data:", error);
      res.status(500).json({ message: "Error fetching analytics data" });
    }
  });
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Configure authentication
  configureAuth(app);
  
  // Setup dashboard and analytics routes
  setupDashboardAndAnalyticsRoutes(app);
  
  // Register student and analytics API routes
  app.use("/api", studentRouter);
  app.use("/api", analyticsRouter);
  
  // Register auth public routes (password reset, etc.)
  app.use("/api", authRouter);
  
  // Register faculty-subject assignment routes
  app.use("/api", facultyRouter);
  
  // Register notification routes
  app.use("/api", notificationRouter);

  // Add students endpoint for email notifications
  app.get("/api/students", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      
      // Build where conditions
      const whereConditions = [
        eq(users.role, USER_ROLES.STUDENT),
        eq(users.isActive, true)
      ];

      // If user is not super admin, filter by institute
      if (user.role !== USER_ROLES.SUPER_ADMIN && user.instituteId) {
        whereConditions.push(eq(users.instituteId, user.instituteId));
      }

      // Get students from the user's institute
      const students = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          instituteId: users.instituteId,
        })
        .from(users)
        .where(and(...whereConditions));
      
      res.json({ students });
    } catch (error) {
      console.error("Error fetching students:", error);
      res.status(500).json({ message: "Error fetching students" });
    }
  });

  // Register email settings routes (simplified)
  const emailSettingsModule = await import('./email-settings-routes-backup');
  app.use("/api/email-settings", emailSettingsModule.emailSettingsRouter);

  // Authentication Routes
  // Create a more direct login endpoint implementation
  app.post("/api/auth/login", async (req, res, next) => {
    try {
      console.log("Login attempt with:", { 
        username: req.body.username,
        received_body: JSON.stringify(req.body),
        content_type: req.headers['content-type']
      });
      
      if (!req.body || !req.body.username || !req.body.password) {
        console.log("Missing credentials in request");
        return res.status(400).json({ message: "Username and password are required" });
      }
      
      // Find user directly
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.username, req.body.username));
      
      if (!user) {
        console.log(`User not found: ${req.body.username}`);
        return res.status(401).json({ message: "Invalid username or password" });
      }
      
      console.log(`User found: ${user.username}, comparing passwords`);
      
      // Compare passwords
      const isMatch = await bcrypt.compare(req.body.password, user.password);
      
      if (!isMatch) {
        console.log(`Password mismatch for user: ${user.username}`);
        return res.status(401).json({ message: "Invalid username or password" });
      }
      
      if (!user.isActive) {
        console.log(`Account is deactivated: ${user.username}`);
        return res.status(401).json({ message: "Account is deactivated" });
      }
      
      console.log(`Authentication successful for: ${user.username}`);
      
      // Set up session and login
      req.login(user, async (loginErr) => {
        if (loginErr) {
          console.error("Login session error:", loginErr);
          return next(loginErr);
        }
        
        // Update last login timestamp
        try {
          await db
            .update(users)
            .set({ lastLoginAt: new Date() })
            .where(eq(users.id, user.id));
        } catch (updateErr) {
          console.error("Error updating last login time:", updateErr);
          // Continue even if update fails
        }
        
        // Remove password before sending user data
        const { password, ...userWithoutPassword } = user;
        
        console.log("Login successful, session established for user:", userWithoutPassword.username);
        console.log("Session ID:", req.sessionID);
        
        return res.json({
          message: "Login successful",
          user: userWithoutPassword
        });
      });
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({ message: "Internal server error during login" });
    }
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user with email or username already exists
      const existingUsers = await db
        .select()
        .from(users)
        .where(
          inArray(users.username, [userData.username]) ||
          inArray(users.email, [userData.email])
        );
      
      if (existingUsers.length > 0) {
        return res.status(400).json({
          message: "User with that username or email already exists"
        });
      }
      
      // Hash password
      const hashedPassword = await hashPassword(userData.password);
      
      // Insert user
      const [newUser] = await db
        .insert(users)
        .values({
          ...userData,
          password: hashedPassword
        })
        .returning();
      
      // Log activity
      if (newUser.instituteId) {
        await logActivity(
          newUser.id,
          newUser.instituteId,
          "User Registration",
          { name: newUser.name, role: newUser.role }
        );
      }
      
      // Remove password from response
      const { password, ...userWithoutPassword } = newUser;
      
      res.status(201).json({
        message: "User registered successfully",
        user: userWithoutPassword
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid user data",
          errors: error.errors
        });
      }
      res.status(500).json({
        message: "Error registering user"
      });
    }
  });

  app.get("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Error during logout" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get("/api/auth/user", requireAuth, (req, res) => {
    const user = req.user as any;
    // Remove password before sending
    const { password, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword });
  });

  // Institute Routes
  app.get("/api/institutes", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN]), async (req, res) => {
    try {
      const allInstitutes = await db.select().from(institutes);
      res.json({ institutes: allInstitutes });
    } catch (error) {
      res.status(500).json({
        message: "Error fetching institutes"
      });
    }
  });
  
  // Public institute route - temporarily allow access without auth for testing
  app.get("/api/institutes/public", async (req, res) => {
    try {
      const allInstitutes = await db.select().from(institutes);
      console.log("Public institutes endpoint - returning:", allInstitutes);
      res.json({ institutes: allInstitutes });
    } catch (error) {
      console.error("Error fetching institutes:", error);
      res.status(500).json({
        message: "Error fetching institutes"
      });
    }
  });

  app.get("/api/institutes/:id", requireAuth, requireInstituteAccess, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const [institute] = await db.select().from(institutes).where(eq(institutes.id, id));
      
      if (!institute) {
        return res.status(404).json({
          message: "Institute not found"
        });
      }
      
      res.json({ institute });
    } catch (error) {
      res.status(500).json({
        message: "Error fetching institute"
      });
    }
  });

  app.post("/api/institutes", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN]), async (req, res) => {
    try {
      const user = req.user as any;
      const instituteData = insertInstituteSchema.parse(req.body);
      
      // Check if subdomain is already taken
      const [existingInstitute] = await db
        .select()
        .from(institutes)
        .where(eq(institutes.subdomain, instituteData.subdomain));
      
      if (existingInstitute) {
        return res.status(400).json({
          message: "Subdomain is already taken"
        });
      }
      
      // Insert institute
      const [newInstitute] = await db
        .insert(institutes)
        .values(instituteData)
        .returning();
      
      // Log activity
      await logActivity(
        user.id,
        newInstitute.id,
        "Institute Created",
        { name: newInstitute.name }
      );
      
      res.status(201).json({
        message: "Institute created successfully",
        institute: newInstitute
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid institute data",
          errors: error.errors
        });
      }
      res.status(500).json({
        message: "Error creating institute"
      });
    }
  });

  app.patch("/api/institutes/:id", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
    try {
      const user = req.user as any;
      const id = parseInt(req.params.id);
      const instituteData = insertInstituteSchema.parse(req.body);
      
      // Update institute
      const [updatedInstitute] = await db
        .update(institutes)
        .set({
          ...instituteData,
          updatedAt: new Date()
        })
        .where(eq(institutes.id, id))
        .returning();
      
      if (!updatedInstitute) {
        return res.status(404).json({
          message: "Institute not found"
        });
      }
      
      // Log activity
      await logActivity(
        user.id,
        updatedInstitute.id,
        "Institute Updated",
        { name: updatedInstitute.name }
      );
      
      res.json({
        message: "Institute updated successfully",
        institute: updatedInstitute
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid institute data",
          errors: error.errors
        });
      }
      res.status(500).json({
        message: "Error updating institute"
      });
    }
  });

  app.delete("/api/institutes/:id", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN]), async (req, res) => {
    try {
      const user = req.user as any;
      const id = parseInt(req.params.id);
      
      // Check if institute exists
      const [institute] = await db.select().from(institutes).where(eq(institutes.id, id));
      
      if (!institute) {
        return res.status(404).json({
          message: "Institute not found"
        });
      }
      
      // Check if institute has any users
      const instituteUsers = await db.select().from(users).where(eq(users.instituteId, id));
      
      if (instituteUsers.length > 0) {
        return res.status(400).json({
          message: "Cannot delete institute with active users. Please reassign or delete users first."
        });
      }
      
      // Delete related activities first
      await db.delete(activities).where(eq(activities.instituteId, id));
      
      // Delete institute
      await db.delete(institutes).where(eq(institutes.id, id));
      
      // If user has an instituteId, log the activity there
      if (user.instituteId) {
        await logActivity(
          user.id,
          user.instituteId,
          "Institute Deleted",
          { name: institute.name, id }
        );
      }
      // If no instituteId, we skip logging since we can't log without a valid instituteId
      
      res.json({
        message: "Institute deleted successfully"
      });
    } catch (error) {
      console.error("Error deleting institute:", error);
      res.status(500).json({
        message: "Error deleting institute"
      });
    }
  });

  // User Routes
  app.get("/api/users", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
    try {
      const user = req.user as any;
      let userQuery = db.select({
        id: users.id,
        name: users.name,
        email: users.email,
        username: users.username,
        role: users.role,
        instituteId: users.instituteId,
        isActive: users.isActive,
        createdAt: users.createdAt,
        lastLoginAt: users.lastLoginAt
      }).from(users);
      
      // Filter by institute if not super admin
      if (user.role !== USER_ROLES.SUPER_ADMIN && user.instituteId) {
        userQuery = userQuery.where(eq(users.instituteId, user.instituteId));
      }
      
      const allUsers = await userQuery;
      res.json({ users: allUsers });
    } catch (error) {
      res.status(500).json({
        message: "Error fetching users"
      });
    }
  });

  app.post("/api/users", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
    try {
      const currentUser = req.user as any;
      const userData = insertUserSchema.parse(req.body);
      
      // Check if current user has permission to create users for the institute
      if (
        currentUser.role !== USER_ROLES.SUPER_ADMIN && 
        (currentUser.instituteId !== userData.instituteId)
      ) {
        return res.status(403).json({
          message: "You don't have permission to create users for this institute"
        });
      }
      
      // Check if user with email or username already exists
      const existingUsers = await db
        .select()
        .from(users)
        .where(
          inArray(users.username, [userData.username]) ||
          inArray(users.email, [userData.email])
        );
      
      if (existingUsers.length > 0) {
        return res.status(400).json({
          message: "User with that username or email already exists"
        });
      }
      
      // Hash password
      const hashedPassword = await hashPassword(userData.password);
      
      // Insert user
      const [newUser] = await db
        .insert(users)
        .values({
          ...userData,
          password: hashedPassword
        })
        .returning();
      
      // Log activity
      await logActivity(
        currentUser.id,
        newUser.instituteId || currentUser.instituteId,
        "User Created",
        { name: newUser.name, role: newUser.role }
      );
      
      // Remove password from response
      const { password, ...userWithoutPassword } = newUser;
      
      res.status(201).json({
        message: "User created successfully",
        user: userWithoutPassword
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid user data",
          errors: error.errors
        });
      }
      res.status(500).json({
        message: "Error creating user"
      });
    }
  });

  // Update user endpoint
  app.patch("/api/users/:id", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
    try {
      const currentUser = req.user as any;
      const { id } = req.params;
      const userId = parseInt(id);
      
      // Check if user exists
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId));
      
      if (!existingUser) {
        return res.status(404).json({
          message: "User not found"
        });
      }
      
      // Check if current user has permission to update this user
      if (
        currentUser.role !== USER_ROLES.SUPER_ADMIN && 
        (existingUser.instituteId !== currentUser.instituteId)
      ) {
        return res.status(403).json({
          message: "You don't have permission to update this user"
        });
      }
      
      // Create a partial user update schema without the password field
      const updateData = req.body;
      console.log("Update user data received:", updateData);
      
      // Update user with all provided fields
      const [updatedUser] = await db
        .update(users)
        .set({
          ...updateData,
          // Only add these if they are part of the update data
          name: updateData.name !== undefined ? updateData.name : undefined,
          username: updateData.username !== undefined ? updateData.username : undefined,
          email: updateData.email !== undefined ? updateData.email : undefined,
          role: updateData.role !== undefined ? updateData.role : undefined,
          instituteId: updateData.instituteId !== undefined ? updateData.instituteId : undefined,
          isActive: updateData.isActive !== undefined ? updateData.isActive : undefined,
          updatedAt: new Date()
        })
        .where(eq(users.id, userId))
        .returning();
      
      // Log activity
      try {
        await logActivity(
          currentUser.id, // Use the authenticated user's ID
          updatedUser.instituteId || currentUser.instituteId,
          "User Updated",
          { name: updatedUser.name, role: updatedUser.role }
        );
      } catch (logError) {
        console.error("Error logging activity:", logError);
        // Continue with the response even if logging fails
      }
      
      // Remove password from response
      const { password, ...userWithoutPassword } = updatedUser;
      
      console.log("User updated successfully:", userWithoutPassword);
      
      res.json({
        message: "User updated successfully",
        user: userWithoutPassword
      });
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({
        message: "Error updating user"
      });
    }
  });

  // Subject Routes - Authentication temporarily disabled for development
  app.get("/api/subjects", async (req, res) => {
    try {
      // Log the request query parameters
      console.log("Debug - Subjects API Request Query:", req.query);
      
      let subjectQuery = db.select().from(subjects);
      
      // If instituteId is provided in query params, filter by it
      if (req.query.instituteId) {
        const instituteId = parseInt(req.query.instituteId as string);
        console.log("Debug - Filtering subjects by instituteId:", instituteId);
        subjectQuery = subjectQuery.where(eq(subjects.instituteId, instituteId));
      } else {
        console.log("Debug - No instituteId filter applied, returning all subjects");
      }
      
      // Execute the query and get the results
      const allSubjects = await subjectQuery;
      
      // Debug: Let's log what we're getting from the database
      console.log("Debug - Subjects from DB:", allSubjects);
      
      // Return the response
      res.json({ subjects: allSubjects });
    } catch (error) {
      console.error("Error fetching subjects:", error);
      res.status(500).json({
        message: "Error fetching subjects"
      });
    }
  });

  app.post("/api/subjects", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
    try {
      const user = req.user as any;
      const subjectData = insertSubjectSchema.parse(req.body);
      
      // Check if current user has permission to create subjects for the institute
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        (user.instituteId !== subjectData.instituteId)
      ) {
        return res.status(403).json({
          message: "You don't have permission to create subjects for this institute"
        });
      }
      
      // Insert subject
      const [newSubject] = await db
        .insert(subjects)
        .values(subjectData)
        .returning();
      
      // Log activity
      await logActivity(
        user.id,
        newSubject.instituteId,
        "Subject Created",
        { name: newSubject.name, code: newSubject.code }
      );
      
      res.status(201).json({
        message: "Subject created successfully",
        subject: newSubject
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid subject data",
          errors: error.errors
        });
      }
      res.status(500).json({
        message: "Error creating subject"
      });
    }
  });
  
  // Update subject
  app.patch("/api/subjects/:id", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
    try {
      const user = req.user as any;
      const { id } = req.params;
      const subjectData = insertSubjectSchema.parse(req.body);
      
      // Check if subject exists
      const [subject] = await db
        .select()
        .from(subjects)
        .where(eq(subjects.id, parseInt(id)));
      
      if (!subject) {
        return res.status(404).json({
          message: "Subject not found"
        });
      }
      
      // Check if current user has permission to update this subject
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        (user.instituteId !== subject.instituteId)
      ) {
        return res.status(403).json({
          message: "You don't have permission to update this subject"
        });
      }
      
      // Update subject
      const [updatedSubject] = await db
        .update(subjects)
        .set({
          ...subjectData,
          updatedAt: new Date()
        })
        .where(eq(subjects.id, parseInt(id)))
        .returning();
      
      // Log activity
      await logActivity(
        user.id,
        updatedSubject.instituteId,
        "Subject Updated",
        { name: updatedSubject.name, code: updatedSubject.code }
      );
      
      res.json({
        message: "Subject updated successfully",
        subject: updatedSubject
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid subject data",
          errors: error.errors
        });
      }
      console.error("Error updating subject:", error);
      res.status(500).json({
        message: "Error updating subject"
      });
    }
  });
  
  // Delete subject
  app.delete("/api/subjects/:id", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
    try {
      const user = req.user as any;
      const { id } = req.params;
      
      // Check if subject exists
      const [subject] = await db
        .select()
        .from(subjects)
        .where(eq(subjects.id, parseInt(id)));
      
      if (!subject) {
        return res.status(404).json({
          message: "Subject not found"
        });
      }
      
      // Check if current user has permission to delete this subject
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        (user.instituteId !== subject.instituteId)
      ) {
        return res.status(403).json({
          message: "You don't have permission to delete this subject"
        });
      }
      
      // TODO: Delete associated chapters, topics, and questions
      // For now, we'll just delete the subject directly
      
      // Delete subject
      await db
        .delete(subjects)
        .where(eq(subjects.id, parseInt(id)));
      
      // Log activity
      await logActivity(
        user.id,
        subject.instituteId,
        "Subject Deleted",
        { name: subject.name, code: subject.code }
      );
      
      res.json({
        message: "Subject deleted successfully"
      });
    } catch (error) {
      console.error("Error deleting subject:", error);
      res.status(500).json({
        message: "Error deleting subject"
      });
    }
  });

  // Chapter Routes - Authentication temporarily disabled for development
  app.get("/api/chapters", async (req, res) => {
    try {
      let chapterQuery = db.select().from(chapters);
      
      // Filter by subject if provided
      if (req.query.subjectId) {
        chapterQuery = chapterQuery.where(eq(chapters.subjectId, parseInt(req.query.subjectId as string)));
      }
      
      const allChapters = await chapterQuery;
      res.json({ chapters: allChapters });
    } catch (error) {
      console.error("Error fetching chapters:", error);
      res.status(500).json({
        message: "Error fetching chapters"
      });
    }
  });

  app.post("/api/chapters", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req, res) => {
    try {
      const user = req.user as any;
      const chapterData = insertChapterSchema.parse(req.body);
      
      // Verify the subject exists and user has access to it
      const [subject] = await db
        .select()
        .from(subjects)
        .where(eq(subjects.id, chapterData.subjectId));
      
      if (!subject) {
        return res.status(404).json({
          message: "Subject not found"
        });
      }
      
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        user.instituteId !== subject.instituteId
      ) {
        return res.status(403).json({
          message: "You don't have permission to create chapters for this subject"
        });
      }
      
      // Insert chapter
      const [newChapter] = await db
        .insert(chapters)
        .values(chapterData)
        .returning();
      
      // Log activity
      await logActivity(
        user.id,
        subject.instituteId,
        "Chapter Created",
        { name: newChapter.name, subjectId: newChapter.subjectId }
      );
      
      res.status(201).json({
        message: "Chapter created successfully",
        chapter: newChapter
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid chapter data",
          errors: error.errors
        });
      }
      res.status(500).json({
        message: "Error creating chapter"
      });
    }
  });

  // Topic Routes - Authentication temporarily disabled for development
  app.get("/api/topics", async (req, res) => {
    try {
      let topicQuery = db.select().from(topics);
      
      // Filter by chapter if provided
      if (req.query.chapterId) {
        topicQuery = topicQuery.where(eq(topics.chapterId, parseInt(req.query.chapterId as string)));
      }
      
      const allTopics = await topicQuery;
      res.json({ topics: allTopics });
    } catch (error) {
      console.error("Error fetching topics:", error);
      res.status(500).json({
        message: "Error fetching topics"
      });
    }
  });

  app.post("/api/topics", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req, res) => {
    try {
      console.log("Topic creation request body:", JSON.stringify(req.body, null, 2));
      
      // Ultra-simple approach using direct SQL - we know this works from our manual test
      await db.execute(sql`
        INSERT INTO topics (chapter_id, name, description)
        VALUES (${req.body.chapterId}, ${req.body.name}, ${req.body.description || null})
      `);
      
      // Get the newly created topic
      const [newTopic] = await db
        .select()
        .from(topics)
        .where(and(
          eq(topics.chapterId, req.body.chapterId),
          eq(topics.name, req.body.name)
        ))
        .orderBy(desc(topics.createdAt))
        .limit(1);
      
      console.log("Topic created successfully:", newTopic);
      
      res.status(201).json({
        message: "Topic created successfully",
        topic: newTopic
      });
    } catch (error) {
      console.error("ERROR CREATING TOPIC:", error);
      
      res.status(500).json({
        message: "Error creating topic", 
        details: error instanceof Error ? error.message : String(error)
      });
    }
  });
  
  // Add a dedicated route for updating topics
  app.post("/api/update-topic/:id", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const topicData = req.body;
      
      console.log(`Updating topic ${id} with data:`, JSON.stringify(topicData, null, 2));
      
      // Use direct SQL for update
      await db.execute(sql`
        UPDATE topics
        SET 
          chapter_id = ${topicData.chapterId}, 
          name = ${topicData.name}, 
          description = ${topicData.description || null},
          updated_at = NOW()
        WHERE id = ${id}
      `);
      
      // Get the updated topic
      const [updatedTopic] = await db
        .select()
        .from(topics)
        .where(eq(topics.id, id));
      
      if (!updatedTopic) {
        return res.status(404).json({
          message: "Topic not found"
        });
      }
      
      // Make sure we're sending the response as JSON with the correct content type
      res.setHeader('Content-Type', 'application/json');
      res.status(200).json({
        message: "Topic updated successfully",
        topic: updatedTopic
      });
    } catch (error) {
      console.error("ERROR UPDATING TOPIC:", error);
      
      res.setHeader('Content-Type', 'application/json');
      res.status(500).json({
        message: "Error updating topic",
        details: error instanceof Error ? error.message : String(error)
      });
    }
  });
  
  // Add DELETE route for topics using POST instead of DELETE
  app.post("/api/delete-topic/:id", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      console.log(`Deleting topic ${id}`);
      
      // Use direct SQL for deletion
      await db.execute(sql`DELETE FROM topics WHERE id = ${id}`);
      
      // Make sure we're sending the response as JSON with the correct content type
      res.setHeader('Content-Type', 'application/json');
      res.status(200).json({
        message: "Topic deleted successfully"
      });
    } catch (error) {
      console.error("ERROR DELETING TOPIC:", error);
      
      res.setHeader('Content-Type', 'application/json');
      res.status(500).json({
        message: "Error deleting topic",
        details: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Question Routes
  app.get("/api/questions", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      let questionQuery = db.select().from(questions);
      
      // Apply filters
      if (user.role !== USER_ROLES.SUPER_ADMIN && user.instituteId) {
        questionQuery = questionQuery.where(eq(questions.instituteId, user.instituteId));
      } else if (req.query.instituteId) {
        questionQuery = questionQuery.where(eq(questions.instituteId, parseInt(req.query.instituteId as string)));
      }
      
      if (req.query.subjectId) {
        questionQuery = questionQuery.where(eq(questions.subjectId, parseInt(req.query.subjectId as string)));
      }
      
      if (req.query.chapterId) {
        questionQuery = questionQuery.where(eq(questions.chapterId, parseInt(req.query.chapterId as string)));
      }
      
      if (req.query.topicId) {
        questionQuery = questionQuery.where(eq(questions.topicId, parseInt(req.query.topicId as string)));
      }
      
      if (req.query.difficulty) {
        questionQuery = questionQuery.where(eq(questions.difficulty, req.query.difficulty as string));
      }
      
      if (req.query.type) {
        questionQuery = questionQuery.where(eq(questions.type, req.query.type as string));
      }
      
      const allQuestions = await questionQuery;
      res.json({ questions: allQuestions });
    } catch (error) {
      res.status(500).json({
        message: "Error fetching questions"
      });
    }
  });

  app.post("/api/questions", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req, res) => {
    try {
      const user = req.user as any;
      const questionData = insertQuestionSchema.parse(req.body);
      
      // Set createdBy to current user
      questionData.createdBy = user.id;
      
      // Verify the subject exists and user has access to it
      const [subject] = await db
        .select()
        .from(subjects)
        .where(eq(subjects.id, questionData.subjectId));
      
      if (!subject) {
        return res.status(404).json({
          message: "Subject not found"
        });
      }
      
      // For users other than SUPER_ADMIN, verify institute match
      if (user.role !== USER_ROLES.SUPER_ADMIN && user.instituteId !== subject.instituteId) {
        return res.status(403).json({
          message: "You don't have permission to create questions for this subject"
        });
      }
      
      // For SUPER_ADMIN, verify the questionData.instituteId matches the subject's instituteId
      if (user.role === USER_ROLES.SUPER_ADMIN && questionData.instituteId !== subject.instituteId) {
        return res.status(400).json({
          message: "The selected institute doesn't match the institute of the selected subject"
        });
      }
      
      // Force instituteId to match the subject's instituteId for consistency
      questionData.instituteId = subject.instituteId;
      
      // Insert question
      const [newQuestion] = await db
        .insert(questions)
        .values(questionData)
        .returning();
      
      // Log activity
      await logActivity(
        user.id,
        subject.instituteId,
        "Question Created",
        { type: newQuestion.type, subjectId: newQuestion.subjectId }
      );
      
      res.status(201).json({
        message: "Question created successfully",
        question: newQuestion
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid question data",
          errors: error.errors
        });
      }
      res.status(500).json({
        message: "Error creating question"
      });
    }
  });

  // Paper Template Routes
  // Get all templates
  app.get("/api/paper-templates", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      let templateQuery = db.select().from(paperTemplates);
      
      // Filter by institute if not super admin
      if (user.role !== USER_ROLES.SUPER_ADMIN && user.instituteId) {
        templateQuery = templateQuery.where(eq(paperTemplates.instituteId, user.instituteId));
      } else if (req.query.instituteId) {
        templateQuery = templateQuery.where(eq(paperTemplates.instituteId, parseInt(req.query.instituteId as string)));
      }
      
      const allTemplates = await templateQuery;
      
      // Parse the settings JSON for each template
      const formattedTemplates = allTemplates.map(template => ({
        ...template,
        settings: typeof template.settings === 'string' 
          ? JSON.parse(template.settings) 
          : template.settings
      }));
      
      res.json({ templates: formattedTemplates });
    } catch (error) {
      console.error("Error fetching paper templates:", error);
      res.status(500).json({
        message: "Error fetching paper templates"
      });
    }
  });
  
  // Get a single template by ID
  app.get("/api/paper-templates/:id", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const templateId = parseInt(req.params.id);
      
      if (isNaN(templateId)) {
        return res.status(400).json({
          message: "Invalid template ID"
        });
      }
      
      const [template] = await db
        .select()
        .from(paperTemplates)
        .where(eq(paperTemplates.id, templateId));
      
      if (!template) {
        return res.status(404).json({
          message: "Template not found"
        });
      }
      
      // Check if user has access to the template
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        user.instituteId !== template.instituteId
      ) {
        return res.status(403).json({
          message: "You don't have permission to view this template"
        });
      }
      
      // Parse the settings JSON
      const formattedTemplate = {
        ...template,
        settings: typeof template.settings === 'string' 
          ? JSON.parse(template.settings) 
          : template.settings
      };
      
      res.json({ template: formattedTemplate });
    } catch (error) {
      console.error("Error fetching template:", error);
      res.status(500).json({
        message: "Error fetching template"
      });
    }
  });
  
  // Create a new template
  app.post("/api/paper-templates", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      
      // Validate the request body
      const result = insertPaperTemplateSchema.safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({
          message: "Invalid template data",
          errors: result.error.format()
        });
      }
      
      // Check if user has access to the institute
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        user.instituteId !== req.body.instituteId
      ) {
        return res.status(403).json({
          message: "You don't have permission to create templates for this institute"
        });
      }
      
      // Convert settings to JSON string if it's an object
      const settings = typeof req.body.settings === 'object' 
        ? JSON.stringify(req.body.settings) 
        : req.body.settings;
      
      // Create the template
      const [newTemplate] = await db
        .insert(paperTemplates)
        .values({
          ...req.body,
          createdBy: user.id,
          settings
        })
        .returning();
      
      // Log the activity
      await logActivity(
        user.id, 
        req.body.instituteId, 
        "Created paper template", 
        { templateId: newTemplate.id, templateName: newTemplate.name }
      );
      
      // Format the response
      const formattedTemplate = {
        ...newTemplate,
        settings: typeof newTemplate.settings === 'string' 
          ? JSON.parse(newTemplate.settings) 
          : newTemplate.settings
      };
      
      res.status(201).json({ 
        message: "Template created successfully",
        template: formattedTemplate
      });
    } catch (error) {
      console.error("Error creating template:", error);
      res.status(500).json({
        message: "Error creating template"
      });
    }
  });
  
  // Update a template
  app.patch("/api/paper-templates/:id", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const templateId = parseInt(req.params.id);
      
      if (isNaN(templateId)) {
        return res.status(400).json({
          message: "Invalid template ID"
        });
      }
      
      // Get the existing template
      const [existingTemplate] = await db
        .select()
        .from(paperTemplates)
        .where(eq(paperTemplates.id, templateId));
      
      if (!existingTemplate) {
        return res.status(404).json({
          message: "Template not found"
        });
      }
      
      // Check if user has access to the template
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        user.instituteId !== existingTemplate.instituteId
      ) {
        return res.status(403).json({
          message: "You don't have permission to update this template"
        });
      }
      
      // Process settings - keep original if not provided
      let settings = existingTemplate.settings;
      if (req.body.settings) {
        settings = typeof req.body.settings === 'object' 
          ? JSON.stringify(req.body.settings) 
          : req.body.settings;
      }
      
      // Update the template
      const [updatedTemplate] = await db
        .update(paperTemplates)
        .set({
          name: req.body.name || existingTemplate.name,
          description: req.body.description !== undefined ? req.body.description : existingTemplate.description,
          subjectId: req.body.subjectId !== undefined ? req.body.subjectId : existingTemplate.subjectId,
          duration: req.body.duration || existingTemplate.duration,
          totalMarks: req.body.totalMarks || existingTemplate.totalMarks,
          settings,
          updatedAt: new Date()
        })
        .where(eq(paperTemplates.id, templateId))
        .returning();
      
      // Log the activity
      await logActivity(
        user.id, 
        existingTemplate.instituteId, 
        "Updated paper template", 
        { templateId, templateName: updatedTemplate.name }
      );
      
      // Format the response
      const formattedTemplate = {
        ...updatedTemplate,
        settings: typeof updatedTemplate.settings === 'string' 
          ? JSON.parse(updatedTemplate.settings) 
          : updatedTemplate.settings
      };
      
      res.json({ 
        message: "Template updated successfully",
        template: formattedTemplate
      });
    } catch (error) {
      console.error("Error updating template:", error);
      res.status(500).json({
        message: "Error updating template"
      });
    }
  });
  
  // Delete a template
  app.delete("/api/paper-templates/:id", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const templateId = parseInt(req.params.id);
      
      if (isNaN(templateId)) {
        return res.status(400).json({
          message: "Invalid template ID"
        });
      }
      
      // Get the existing template
      const [existingTemplate] = await db
        .select()
        .from(paperTemplates)
        .where(eq(paperTemplates.id, templateId));
      
      if (!existingTemplate) {
        return res.status(404).json({
          message: "Template not found"
        });
      }
      
      // Check if user has access to the template
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        user.instituteId !== existingTemplate.instituteId
      ) {
        return res.status(403).json({
          message: "You don't have permission to delete this template"
        });
      }
      
      // Check if the template is used in any papers
      const [paperCount] = await db
        .select({ count: count() })
        .from(questionPapers)
        .where(eq(questionPapers.templateId, templateId));
        
      if (paperCount && paperCount.count > 0) {
        return res.status(400).json({
          message: "This template is being used in question papers and cannot be deleted"
        });
      }
      
      // Delete the template
      const [deletedTemplate] = await db
        .delete(paperTemplates)
        .where(eq(paperTemplates.id, templateId))
        .returning();
      
      // Log the activity
      await logActivity(
        user.id, 
        existingTemplate.instituteId, 
        "Deleted paper template", 
        { templateId, templateName: existingTemplate.name }
      );
      
      res.json({ 
        message: "Template deleted successfully",
        id: deletedTemplate.id
      });
    } catch (error) {
      console.error("Error deleting template:", error);
      res.status(500).json({
        message: "Error deleting template"
      });
    }
  });

  // This endpoint is now handled by the new implementation above

  // Question Paper Routes
  app.get("/api/question-papers", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      let paperQuery = db.select().from(questionPapers);
      
      // Filter by institute if not super admin
      if (user.role !== USER_ROLES.SUPER_ADMIN && user.instituteId) {
        paperQuery = paperQuery.where(eq(questionPapers.instituteId, user.instituteId));
      } else if (req.query.instituteId) {
        paperQuery = paperQuery.where(eq(questionPapers.instituteId, parseInt(req.query.instituteId as string)));
      }
      
      // Filter by subject if provided
      if (req.query.subjectId) {
        paperQuery = paperQuery.where(eq(questionPapers.subjectId, parseInt(req.query.subjectId as string)));
      }
      
      // Filter by status if provided
      if (req.query.status) {
        paperQuery = paperQuery.where(eq(questionPapers.status, req.query.status as string));
      }
      
      // Order by creation date (most recent first)
      paperQuery = paperQuery.orderBy(desc(questionPapers.createdAt));
      
      const allPapers = await paperQuery;
      res.json({ papers: allPapers });
    } catch (error) {
      res.status(500).json({
        message: "Error fetching question papers"
      });
    }
  });

  app.get("/api/question-papers/:id", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const id = parseInt(req.params.id);
      
      // Get the paper
      const [paper] = await db
        .select()
        .from(questionPapers)
        .where(eq(questionPapers.id, id));
      
      if (!paper) {
        return res.status(404).json({
          message: "Question paper not found"
        });
      }
      
      // Check if user has access to the paper
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        user.instituteId !== paper.instituteId
      ) {
        return res.status(403).json({
          message: "You don't have permission to view this question paper"
        });
      }
      
      // Get the paper questions
      const paperQuestionsResult = await db
        .select()
        .from(paperQuestions)
        .where(eq(paperQuestions.paperId, id));
      
      // Get the question details for each paper question
      const questionIds = paperQuestionsResult.map(pq => pq.questionId);
      const questionsList = await db
        .select()
        .from(questions)
        .where(inArray(questions.id, questionIds));
      
      // Map questions to paper questions
      const questionsMap = new Map(questionsList.map(q => [q.id, q]));
      const paperQuestionsWithDetails = paperQuestionsResult.map(pq => ({
        ...pq,
        question: questionsMap.get(pq.questionId)
      }));
      
      res.json({
        paper,
        paperQuestions: paperQuestionsWithDetails
      });
    } catch (error) {
      res.status(500).json({
        message: "Error fetching question paper"
      });
    }
  });

  app.post("/api/question-papers", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req, res) => {
    try {
      const user = req.user as any;
      const paperData = insertQuestionPaperSchema.parse(req.body);
      const { questions: paperQuestionsList, ...questionPaperData } = req.body;
      
      // Set createdBy to current user
      questionPaperData.createdBy = user.id;
      
      // Check if current user has permission for the institute
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        user.instituteId !== questionPaperData.instituteId
      ) {
        return res.status(403).json({
          message: "You don't have permission to create papers for this institute"
        });
      }
      
      // Insert question paper
      const [newPaper] = await db
        .insert(questionPapers)
        .values(questionPaperData)
        .returning();
      
      // Add questions to the paper
      if (paperQuestionsList && Array.isArray(paperQuestionsList)) {
        for (let i = 0; i < paperQuestionsList.length; i++) {
          const pq = paperQuestionsList[i];
          const paperQuestionData = insertPaperQuestionSchema.parse({
            paperId: newPaper.id,
            questionId: pq.questionId,
            sectionName: pq.sectionName,
            questionNumber: pq.questionNumber || i + 1,
            marks: pq.marks
          });
          
          await db.insert(paperQuestions).values(paperQuestionData);
          
          // Increment question usage count
          await db
            .update(questions)
            .set({ usageCount: sql`${questions.usageCount} + 1` })
            .where(eq(questions.id, pq.questionId));
        }
      }
      
      // Log activity
      await logActivity(
        user.id,
        newPaper.instituteId,
        "Question Paper Created",
        { title: newPaper.title }
      );
      
      res.status(201).json({
        message: "Question paper created successfully",
        paper: newPaper
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid paper data",
          errors: error.errors
        });
      }
      res.status(500).json({
        message: "Error creating question paper"
      });
    }
  });

  // Paper Review Routes
  app.put("/api/question-papers/:id/status", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.REVIEWER]), async (req, res) => {
    try {
      const user = req.user as any;
      const id = parseInt(req.params.id);
      const { status } = req.body;
      
      if (!Object.values(PAPER_STATUS).includes(status)) {
        return res.status(400).json({
          message: "Invalid status value"
        });
      }
      
      // Get the paper
      const [paper] = await db
        .select()
        .from(questionPapers)
        .where(eq(questionPapers.id, id));
      
      if (!paper) {
        return res.status(404).json({
          message: "Question paper not found"
        });
      }
      
      // Check if user has access to the paper
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        user.instituteId !== paper.instituteId
      ) {
        return res.status(403).json({
          message: "You don't have permission to update this question paper"
        });
      }
      
      // Update paper status
      const [updatedPaper] = await db
        .update(questionPapers)
        .set({
          status,
          reviewedBy: user.id,
          updatedAt: new Date()
        })
        .where(eq(questionPapers.id, id))
        .returning();
      
      // Log activity
      await logActivity(
        user.id,
        paper.instituteId,
        "Question Paper Status Updated",
        { title: paper.title, status }
      );
      
      res.json({
        message: "Question paper status updated successfully",
        paper: updatedPaper
      });
    } catch (error) {
      res.status(500).json({
        message: "Error updating question paper status"
      });
    }
  });

  // Generate PDF
  app.get("/api/question-papers/:id/generate-pdf", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY, USER_ROLES.REVIEWER]), async (req, res) => {
    try {
      const user = req.user as any;
      const id = parseInt(req.params.id);
      const type = req.query.type as string || 'paper'; // 'paper', 'answer_key', 'solution'
      
      // Get the paper
      const [paper] = await db
        .select()
        .from(questionPapers)
        .where(eq(questionPapers.id, id));
      
      if (!paper) {
        return res.status(404).json({
          message: "Question paper not found"
        });
      }
      
      // Check if user has access to the paper
      if (
        user.role !== USER_ROLES.SUPER_ADMIN && 
        user.instituteId !== paper.instituteId
      ) {
        return res.status(403).json({
          message: "You don't have permission to generate PDF for this question paper"
        });
      }
      
      // Get the institute for branding
      const [institute] = await db
        .select()
        .from(institutes)
        .where(eq(institutes.id, paper.instituteId));
      
      // Get the paper questions with question details
      const paperQuestionsResult = await db
        .select()
        .from(paperQuestions)
        .where(eq(paperQuestions.paperId, id))
        .orderBy(paperQuestions.questionNumber);
      
      const questionIds = paperQuestionsResult.map(pq => pq.questionId);
      const questionsList = await db
        .select()
        .from(questions)
        .where(inArray(questions.id, questionIds));
      
      // Map questions to paper questions
      const questionsMap = new Map(questionsList.map(q => [q.id, q]));
      const paperQuestionsWithDetails = paperQuestionsResult.map(pq => ({
        ...pq,
        question: questionsMap.get(pq.questionId)
      }));
      
      // Get subject information if available
      let subjectName = "";
      if (paper.subjectId) {
        const [subject] = await db
          .select()
          .from(subjects)
          .where(eq(subjects.id, paper.subjectId));
        
        if (subject) {
          subjectName = subject.name;
        }
      }
      
      // Generate HTML for the PDF
      const htmlContent = generatePaperHTML(paper, institute, paperQuestionsWithDetails, subjectName, type);
      
      // Create a temporary file for the PDF
      const outputDir = path.resolve("./temp-pdfs");
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      
      const outputPath = path.join(outputDir, `${type}_${nanoid()}.pdf`);
      
      const launchOptions: any = {
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
        headless: 'new',
      };
      const replitChromium = '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium';
      if (process.env.REPL_ID && require('fs').existsSync(replitChromium)) {
        launchOptions.executablePath = replitChromium;
      } else if (process.env.PUPPETEER_EXECUTABLE_PATH) {
        launchOptions.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
      }
      const browser = await puppeteer.launch(launchOptions);
      const page = await browser.newPage();
      await page.setContent(htmlContent);
      await page.pdf({
        path: outputPath,
        format: 'A4',
        printBackground: true,
        margin: {
          top: '0',
          right: '0',
          bottom: '0',
          left: '0'
        }
      });
      await browser.close();
      
      // Update the paper with the PDF URL
      const pdfUrlField = type === 'answer_key' 
        ? 'answerKeyPdfUrl' 
        : type === 'solution' 
          ? 'solutionPdfUrl'
          : 'paperPdfUrl';
      
      // In a real-world application, we would upload this to S3 or similar
      // For this example, we'll just set a placeholder URL
      const pdfUrl = `/api/pdfs/${path.basename(outputPath)}`;
      
      await db
        .update(questionPapers)
        .set({
          [pdfUrlField]: pdfUrl,
          updatedAt: new Date()
        })
        .where(eq(questionPapers.id, id));
      
      // Log activity
      await logActivity(
        user.id,
        paper.instituteId,
        "PDF Generated",
        { title: paper.title, type }
      );
      
      // Send the file
      res.download(outputPath, `${paper.title}_${type}.pdf`, (err) => {
        if (err) {
          console.error("Error sending file:", err);
        }
        
        // Delete the file after sending
        try {
          fs.unlinkSync(outputPath);
        } catch (e) {
          console.error("Error deleting temporary file:", e);
        }
      });
    } catch (error) {
      console.error("Error generating PDF:", error);
      res.status(500).json({
        message: "Error generating PDF"
      });
    }
  });

  // Analytics Routes
  app.get("/api/analytics/dashboard", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const instituteId = user.role === USER_ROLES.SUPER_ADMIN && req.query.instituteId
        ? parseInt(req.query.instituteId as string)
        : user.instituteId;
      
      if (!instituteId) {
        return res.status(400).json({
          message: "Institute ID is required"
        });
      }
      
      // Get total papers count
      const [{ count: totalPapers }] = await db
        .select({ count: sql`count(*)` })
        .from(questionPapers)
        .where(eq(questionPapers.instituteId, instituteId));
      
      // Get total questions count
      const [{ count: totalQuestions }] = await db
        .select({ count: sql`count(*)` })
        .from(questions)
        .where(eq(questions.instituteId, instituteId));
      
      // Get faculty count
      const [{ count: totalFaculty }] = await db
        .select({ count: sql`count(*)` })
        .from(users)
        .where(
          and(
            eq(users.instituteId, instituteId),
            inArray(users.role, [USER_ROLES.FACULTY, USER_ROLES.REVIEWER])
          )
        );
      
      // Get recent papers
      const recentPapers = await db
        .select()
        .from(questionPapers)
        .where(eq(questionPapers.instituteId, instituteId))
        .orderBy(desc(questionPapers.createdAt))
        .limit(5);
      
      // Get recent activities
      const recentActivities = await db
        .select({
          id: activities.id,
          userId: activities.userId,
          action: activities.action,
          details: activities.details,
          timestamp: activities.timestamp,
          userName: users.name
        })
        .from(activities)
        .leftJoin(users, eq(activities.userId, users.id))
        .where(eq(activities.instituteId, instituteId))
        .orderBy(desc(activities.timestamp))
        .limit(10);
      
      // Get papers by subject
      const papersBySubject = await db
        .select({
          subjectId: questionPapers.subjectId,
          subjectName: subjects.name,
          count: sql`count(*)`
        })
        .from(questionPapers)
        .leftJoin(subjects, eq(questionPapers.subjectId, subjects.id))
        .where(eq(questionPapers.instituteId, instituteId))
        .groupBy(questionPapers.subjectId, subjects.name);
      
      // Get papers generated this month
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      
      const [{ count: papersThisMonth }] = await db
        .select({ count: sql`count(*)` })
        .from(questionPapers)
        .where(
          and(
            eq(questionPapers.instituteId, instituteId),
            sql`${questionPapers.createdAt} >= ${startOfMonth}`
          )
        );
      
      // Calculate percentage increase in papers this month
      const startOfLastMonth = new Date(startOfMonth);
      startOfLastMonth.setMonth(startOfLastMonth.getMonth() - 1);
      
      const [{ count: papersLastMonth }] = await db
        .select({ count: sql`count(*)` })
        .from(questionPapers)
        .where(
          and(
            eq(questionPapers.instituteId, instituteId),
            sql`${questionPapers.createdAt} >= ${startOfLastMonth}`,
            sql`${questionPapers.createdAt} < ${startOfMonth}`
          )
        );
      
      const percentageIncrease = papersLastMonth > 0
        ? Math.round(((papersThisMonth - papersLastMonth) / papersLastMonth) * 100)
        : papersThisMonth > 0 ? 100 : 0;
      
      res.json({
        stats: {
          totalPapers: parseInt(totalPapers as any),
          totalQuestions: parseInt(totalQuestions as any),
          totalFaculty: parseInt(totalFaculty as any),
          papersThisMonth: parseInt(papersThisMonth as any),
          percentageIncrease
        },
        recentPapers,
        recentActivities,
        papersBySubject,
      });
    } catch (error) {
      console.error("Analytics error:", error);
      res.status(500).json({
        message: "Error fetching analytics data"
      });
    }
  });

  // Get activities for a specific user or institute
  app.get("/api/activities", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
    try {
      const user = req.user as any;
      let activityQuery = db
        .select({
          id: activities.id,
          userId: activities.userId,
          action: activities.action,
          details: activities.details,
          timestamp: activities.timestamp,
          userName: users.name
        })
        .from(activities)
        .leftJoin(users, eq(activities.userId, users.id));
      
      // Filter by institute if not super admin
      if (user.role !== USER_ROLES.SUPER_ADMIN && user.instituteId) {
        activityQuery = activityQuery.where(eq(activities.instituteId, user.instituteId));
      } else if (req.query.instituteId) {
        activityQuery = activityQuery.where(eq(activities.instituteId, parseInt(req.query.instituteId as string)));
      }
      
      // Filter by user if provided
      if (req.query.userId) {
        activityQuery = activityQuery.where(eq(activities.userId, parseInt(req.query.userId as string)));
      }
      
      // Order by timestamp (most recent first)
      activityQuery = activityQuery.orderBy(desc(activities.timestamp));
      
      // Add pagination
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;
      
      activityQuery = activityQuery.limit(limit).offset(offset);
      
      const allActivities = await activityQuery;
      
      // Get total count for pagination
      let countQuery = db
        .select({ count: sql`count(*)` })
        .from(activities);
      
      if (user.role !== USER_ROLES.SUPER_ADMIN && user.instituteId) {
        countQuery = countQuery.where(eq(activities.instituteId, user.instituteId));
      } else if (req.query.instituteId) {
        countQuery = countQuery.where(eq(activities.instituteId, parseInt(req.query.instituteId as string)));
      }
      
      if (req.query.userId) {
        countQuery = countQuery.where(eq(activities.userId, parseInt(req.query.userId as string)));
      }
      
      const [{ count: totalCount }] = await countQuery;
      
      res.json({
        activities: allActivities,
        pagination: {
          page,
          limit,
          totalCount: parseInt(totalCount as any),
          totalPages: Math.ceil(parseInt(totalCount as any) / limit)
        }
      });
    } catch (error) {
      res.status(500).json({
        message: "Error fetching activities"
      });
    }
  });

  // Direct SQL endpoints for topic management (completely bypassing Drizzle and middleware)
  app.post("/api/direct-topic-update", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    
    try {
      const id = parseInt(req.body.id);
      const chapterId = parseInt(req.body.chapterId);
      const name = req.body.name;
      const description = req.body.description || "";
      const now = new Date();
      
      console.log(`[DIRECT SQL] Topic update request for ID: ${id}`);
      console.log(`[DIRECT SQL] New data: chapter_id=${chapterId}, name=${name}, description=${description}`);
      
      // Directly use the connection pool
      const { pool } = await import('./db');
      
      // Check if topic exists first
      const checkResult = await pool.query('SELECT id FROM topics WHERE id = $1', [id]);
      
      if (checkResult.rowCount === 0) {
        console.log(`[DIRECT SQL] Topic with ID ${id} not found`);
        return res.status(404).json({ 
          success: false, 
          message: `Topic with ID ${id} not found`
        });
      }
      
      // Use raw SQL to update topic
      const updateQuery = `
        UPDATE topics 
        SET chapter_id = $1, name = $2, description = $3, updated_at = $4
        WHERE id = $5
        RETURNING id, chapter_id as "chapterId", name, description, created_at as "createdAt", updated_at as "updatedAt"
      `;
      
      console.log(`[DIRECT SQL] Executing query: ${updateQuery}`);
      console.log(`[DIRECT SQL] With parameters: [${chapterId}, ${name}, ${description}, ${now}, ${id}]`);
      
      const result = await pool.query(updateQuery, [chapterId, name, description, now, id]);
      
      if (result.rowCount === 0) {
        console.log(`[DIRECT SQL] Update failed - no rows affected`);
        return res.status(404).json({ 
          success: false, 
          message: "Update failed - no rows affected"
        });
      }
      
      const updatedTopic = result.rows[0];
      console.log(`[DIRECT SQL] Update successful: ${JSON.stringify(updatedTopic)}`);
      
      // Log the activity
      if (req.user) {
        try {
          await logActivity(
            req.user.id,
            req.user.instituteId || 0,
            "Updated topic",
            { topicId: id, topicName: name }
          );
        } catch (logError) {
          console.error(`[DIRECT SQL] Error logging activity: ${logError}`);
          // Continue even if logging fails
        }
      }
      
      // Return success response
      return res.json({ 
        success: true, 
        topic: updatedTopic,
        message: "Topic updated successfully"
      });
      
    } catch (error) {
      console.error(`[DIRECT SQL] Error updating topic: ${error}`);
      return res.status(500).json({ 
        success: false, 
        message: error instanceof Error ? error.message : "Failed to update topic"
      });
    }
  });
  
  app.post("/api/direct-topic-delete", requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    
    try {
      const id = parseInt(req.body.id);
      
      console.log(`[DIRECT SQL] Topic delete request for ID: ${id}`);
      
      // Directly use the connection pool
      const { pool } = await import('./db');
      
      // Get topic before deleting to log the activity
      const checkResult = await pool.query('SELECT * FROM topics WHERE id = $1', [id]);
      
      if (checkResult.rowCount === 0) {
        console.log(`[DIRECT SQL] Topic with ID ${id} not found for deletion`);
        return res.status(404).json({ 
          success: false, 
          message: `Topic with ID ${id} not found`
        });
      }
      
      const topicToDelete = checkResult.rows[0];
      console.log(`[DIRECT SQL] Found topic to delete: ${JSON.stringify(topicToDelete)}`);
      
      // Execute the delete operation
      const deleteQuery = 'DELETE FROM topics WHERE id = $1 RETURNING id';
      console.log(`[DIRECT SQL] Executing query: ${deleteQuery} with ID: ${id}`);
      
      const result = await pool.query(deleteQuery, [id]);
      
      if (result.rowCount === 0) {
        console.log(`[DIRECT SQL] Delete failed - no rows affected`);
        return res.status(404).json({ 
          success: false, 
          message: "Delete failed - no rows affected"
        });
      }
      
      console.log(`[DIRECT SQL] Successfully deleted topic with ID: ${id}`);
      
      // Log the activity
      if (req.user) {
        try {
          await logActivity(
            req.user.id,
            req.user.instituteId || 0,
            "Deleted topic",
            { topicId: id, topicName: topicToDelete.name }
          );
        } catch (logError) {
          console.error(`[DIRECT SQL] Error logging activity: ${logError}`);
          // Continue even if logging fails
        }
      }
      
      // Return success response
      return res.json({ 
        success: true, 
        message: "Topic deleted successfully"
      });
      
    } catch (error) {
      console.error(`[DIRECT SQL] Error deleting topic: ${error}`);
      return res.status(500).json({ 
        success: false, 
        message: error instanceof Error ? error.message : "Failed to delete topic"
      });
    }
  });

  return httpServer;
}

// Helper function to generate HTML for paper PDFs
function generatePaperHTML(paper, institute, paperQuestions, subjectName, type) {
  return generateProfessionalPaperHTML(paper, institute, paperQuestions, subjectName, type);
}

// New professional paper generation function matching Cleverb Edutech format
function generateProfessionalPaperHTML(paper, institute, paperQuestions, subjectName, type) {
  // Extract settings and prepare data
  const settings = paper.settings || {};
  const totalQuestions = paperQuestions.length;
  const instituteAddress = institute.address || "Complete Address, City, State, PIN";
  
  // Get topic coverage from questions
  const topicsCovered = getTopicsCoveredFromQuestions(paperQuestions);
  const topicsText = topicsCovered.length > 0 ? topicsCovered.join(', ') : subjectName || 'Various Topics';
  
  if (type === 'paper') {
    return generateQuestionPaperHTML(paper, institute, paperQuestions, subjectName, totalQuestions, instituteAddress, topicsText);
  } else if (type === 'answer_key') {
    return generateAnswerKeyHTML(paper, institute, paperQuestions, subjectName, totalQuestions, instituteAddress);
  } else if (type === 'solution') {
    return generateSolutionHTML(paper, institute, paperQuestions, subjectName, totalQuestions, instituteAddress);
  }
  
  return generateQuestionPaperHTML(paper, institute, paperQuestions, subjectName, totalQuestions, instituteAddress, topicsText);
}

// Helper function to extract topics from questions
function getTopicsCoveredFromQuestions(paperQuestions) {
  const topics = new Set();
  paperQuestions.forEach(pq => {
    if (pq.question && pq.question.topic) {
      topics.add(pq.question.topic);
    }
  });
  return Array.from(topics);
}

function generateQuestionPaperHTML(paper, institute, paperQuestions, subjectName, totalQuestions, instituteAddress, topicsText) {
  const midPoint = Math.ceil(paperQuestions.length / 2);
  const leftQuestions = paperQuestions.slice(0, midPoint);
  const rightQuestions = paperQuestions.slice(midPoint);

  function formatQuestion(pq, index) {
    const question = pq.question;
    const qNum = index + 1;
    let html = `<div class="question"><div class="q-text">${qNum}. ${question.content}</div>`;
    if (question.type.toUpperCase().includes('MCQ') || question.type.toUpperCase() === 'MULTIPLE_CHOICE') {
      const choices = question.options?.choices || [];
      const shortOptions = choices.every(c => (c.text || '').length < 25);
      if (shortOptions && choices.length === 4) {
        html += `<div class="options-grid">`;
        html += choices.map((c, i) => `<span class="opt">(${i+1}) ${c.text || ''}</span>`).join('');
        html += `</div>`;
      } else {
        html += `<div class="options-list">`;
        html += choices.map((c, i) => `<div class="opt-row">(${i+1}) ${c.text || ''}</div>`).join('');
        html += `</div>`;
      }
    }
    html += `</div>`;
    return html;
  }

  const leftHTML = leftQuestions.map((pq, i) => formatQuestion(pq, i)).join('');
  const rightHTML = rightQuestions.map((pq, i) => formatQuestion(pq, i + midPoint)).join('');

  return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${institute.name.toUpperCase()} - ${subjectName.toUpperCase()} TEST</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Times New Roman', 'DejaVu Serif', serif;
            font-size: 9.5pt;
            line-height: 1.35;
            color: #000;
        }
        .page {
            padding: 0;
        }
        .header {
            text-align: center;
            margin-bottom: 8px;
            padding-bottom: 0;
        }
        .institute-name {
            font-size: 13pt;
            font-weight: bold;
            letter-spacing: 0.5px;
            margin-bottom: 1px;
        }
        .institute-address {
            font-size: 8.5pt;
            line-height: 1.25;
            margin-bottom: 1px;
        }
        .test-title {
            font-size: 12pt;
            font-weight: bold;
            text-transform: uppercase;
            margin-top: 10px;
            letter-spacing: 0.3px;
        }
        .topics-section {
            text-align: right;
            margin: 12px 0 6px 0;
            font-size: 8.5pt;
        }
        .topics-label {
            font-weight: bold;
            margin-bottom: 1px;
        }
        .meta-bar {
            display: flex;
            justify-content: space-between;
            font-size: 9pt;
            font-weight: bold;
            margin: 8px 0 10px 0;
            padding: 0;
        }
        .two-col {
            display: table;
            width: 100%;
            table-layout: fixed;
            border-spacing: 12px 0;
        }
        .col {
            display: table-cell;
            vertical-align: top;
            width: 50%;
            font-size: 8.5pt;
            line-height: 1.4;
        }
        .question {
            margin-bottom: 10px;
        }
        .q-text {
            margin-bottom: 3px;
            text-align: justify;
        }
        .options-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 1px 10px;
            margin-left: 14px;
            margin-top: 2px;
        }
        .options-list {
            margin-left: 14px;
            margin-top: 2px;
        }
        .opt-row {
            margin-bottom: 1px;
        }
        .opt {
            display: inline-block;
        }
        .footer {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            font-size: 7.5pt;
            display: flex;
            justify-content: space-between;
            padding: 0 2mm;
        }
        @page {
            margin: 12mm 10mm 14mm 10mm;
        }
    </style>
</head>
<body>
    <div class="page">
        <div class="header">
            <div class="institute-name">${institute.name.toUpperCase()}</div>
            <div class="institute-address">${(instituteAddress || '').split(',').reduce((acc, part, i, arr) => {
              if (i === 0) return part.trim();
              if (i < arr.length - 2) return acc + ', ' + part.trim();
              if (i === arr.length - 2) return acc + ', ' + part.trim() + '<br>';
              return acc + ' ' + part.trim();
            }, '')}</div>
            <div class="test-title">${subjectName.toUpperCase()} TEST</div>
        </div>

        <div class="topics-section">
            <div class="topics-label">Topics covered</div>
            <div>${subjectName}</div>
            <div>${topicsText}</div>
        </div>

        <div class="meta-bar">
            <span>Subject : ${subjectName}</span>
            <span>No. of Questions : ${totalQuestions}</span>
        </div>

        <div class="two-col">
            <div class="col">${leftHTML}</div>
            <div class="col">${rightHTML}</div>
        </div>
    </div>

    <div class="footer">
        <span>https://cleverb.in/branch/exam/generate-paper/${paper.id}</span>
        <span>${subjectName.toUpperCase()} TEST</span>
    </div>
</body>
</html>`;
}

function generateAnswerKeyHTML(paper, institute, paperQuestions, subjectName, totalQuestions, instituteAddress) {
  const answers = paperQuestions.map((pq, index) => {
    const question = pq.question;
    let correctAnswer = 'N/A';
    if (question.type.toUpperCase().includes('MCQ') && question.options?.choices) {
      const correctIndex = question.options.choices.findIndex(choice => choice.isCorrect);
      if (correctIndex !== -1) correctAnswer = (correctIndex + 1).toString();
    }
    return { num: index + 1, ans: correctAnswer };
  });

  const rowSize = 10;
  const rows: string[] = [];
  for (let i = 0; i < answers.length; i += rowSize) {
    const rowItems = answers.slice(i, i + rowSize);
    const cells = rowItems.map(a => `<td>${a.num}) ${a.ans}</td>`).join('');
    rows.push(`<tr>${cells}</tr>`);
  }

  return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${institute.name.toUpperCase()} - Answer Key</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Times New Roman', 'DejaVu Serif', serif;
            font-size: 10pt;
            line-height: 1.3;
            color: #000;
        }
        .header {
            text-align: center;
            margin-bottom: 8px;
        }
        .institute-name {
            font-size: 13pt;
            font-weight: bold;
            letter-spacing: 0.5px;
            margin-bottom: 1px;
        }
        .institute-address {
            font-size: 8.5pt;
            line-height: 1.25;
            margin-bottom: 1px;
        }
        .test-title {
            font-size: 12pt;
            font-weight: bold;
            text-transform: uppercase;
            margin-top: 10px;
        }
        .ak-title {
            text-align: center;
            font-weight: bold;
            font-size: 11pt;
            margin-top: 30px;
            margin-bottom: 4px;
        }
        .ak-subject {
            text-align: center;
            font-size: 10pt;
            margin-bottom: 20px;
        }
        .answers-table {
            width: 90%;
            margin: 0 auto;
            border-collapse: collapse;
            font-weight: bold;
            font-size: 9.5pt;
        }
        .answers-table td {
            padding: 6px 4px;
            text-align: center;
            white-space: nowrap;
        }
        .footer {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            font-size: 7.5pt;
            display: flex;
            justify-content: space-between;
            padding: 0 2mm;
        }
        @page {
            margin: 12mm 10mm 14mm 10mm;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="institute-name">${institute.name.toUpperCase()}</div>
        <div class="institute-address">${instituteAddress}</div>
        <div class="test-title">${subjectName.toUpperCase()} TEST</div>
    </div>

    <div class="ak-title">Answer Key</div>
    <div class="ak-subject">${subjectName}</div>

    <table class="answers-table">
        ${rows.join('\n        ')}
    </table>

    <div class="footer">
        <span>https://cleverb.in/branch/exam/generate-paper/${paper.id}</span>
        <span>${subjectName.toUpperCase()} TEST</span>
    </div>
</body>
</html>`;
}

function generateSolutionHTML(paper, institute, paperQuestions, subjectName, totalQuestions, instituteAddress) {
  const midPoint = Math.ceil(paperQuestions.length / 2);
  const leftSolutions = paperQuestions.slice(0, midPoint);
  const rightSolutions = paperQuestions.slice(midPoint);

  function formatSolution(pq, index) {
    const question = pq.question;
    const qNum = index + 1;
    let correctAnswer = '';
    if (question.type.toUpperCase().includes('MCQ') && question.options?.choices) {
      const correctIndex = question.options.choices.findIndex(choice => choice.isCorrect);
      if (correctIndex !== -1) correctAnswer = `(${correctIndex + 1})`;
    }
    const solutionText = question.solution || 'Solution not provided';
    return `<div class="solution"><strong>${qNum}. ${correctAnswer}</strong> ${solutionText}</div>`;
  }

  const leftHTML = leftSolutions.map((pq, i) => formatSolution(pq, i)).join('');
  const rightHTML = rightSolutions.map((pq, i) => formatSolution(pq, i + midPoint)).join('');

  return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${institute.name.toUpperCase()} - Solutions</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Times New Roman', 'DejaVu Serif', serif;
            font-size: 9pt;
            line-height: 1.35;
            color: #000;
        }
        .header {
            text-align: center;
            margin-bottom: 8px;
        }
        .institute-name {
            font-size: 13pt;
            font-weight: bold;
            letter-spacing: 0.5px;
            margin-bottom: 1px;
        }
        .institute-address {
            font-size: 8.5pt;
            line-height: 1.25;
            margin-bottom: 1px;
        }
        .test-title {
            font-size: 12pt;
            font-weight: bold;
            text-transform: uppercase;
            margin-top: 10px;
        }
        .solutions-title {
            text-align: center;
            font-weight: bold;
            font-size: 11pt;
            margin: 14px 0 12px 0;
        }
        .two-col {
            display: table;
            width: 100%;
            table-layout: fixed;
            border-spacing: 12px 0;
        }
        .col {
            display: table-cell;
            vertical-align: top;
            width: 50%;
            font-size: 8pt;
            line-height: 1.4;
        }
        .solution {
            margin-bottom: 10px;
            text-align: justify;
        }
        .footer {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            font-size: 7.5pt;
            display: flex;
            justify-content: space-between;
            padding: 0 2mm;
        }
        @page {
            margin: 12mm 10mm 14mm 10mm;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="institute-name">${institute.name.toUpperCase()}</div>
        <div class="institute-address">${instituteAddress}</div>
        <div class="test-title">${subjectName.toUpperCase()} TEST</div>
    </div>

    <div class="solutions-title">Hint And Solutions</div>

    <div class="two-col">
        <div class="col">${leftHTML}</div>
        <div class="col">${rightHTML}</div>
    </div>

    <div class="footer">
        <span>https://cleverb.in/branch/exam/generate-paper/${paper.id}</span>
        <span>${subjectName.toUpperCase()} TEST</span>
    </div>
</body>
</html>`;
}
