import express, { Request, Response } from "express";
import { requireAuth, requireRole, requireInstituteAccess } from "./auth";
import { storage } from "./storage";
import { USER_ROLES } from "@shared/schema";
import { and, eq, not, inArray } from "drizzle-orm";
import { db } from "./db";
import { subjects, facultySubjectAssignments, users } from "@shared/schema";

export const facultyRouter = express.Router();

// Get a list of faculty subject assignments for a specific user (faculty)
facultyRouter.get("/faculty/subject-assignments/:userId", 
  requireAuth,
  requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), 
  async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      
      // Only admins can view other faculty assignments, faculty can only view their own
      if (req.user.role === USER_ROLES.FACULTY && req.user.id !== userId) {
        return res.status(403).json({ message: "Forbidden. Faculty can only access their own assignments" });
      }
      
      // Get faculty subject assignments with subject details
      const assignments = await db.select({
        id: facultySubjectAssignments.id,
        userId: facultySubjectAssignments.userId,
        subjectId: facultySubjectAssignments.subjectId,
        instituteId: facultySubjectAssignments.instituteId,
        createdAt: facultySubjectAssignments.createdAt,
        createdBy: facultySubjectAssignments.createdBy,
        subjectName: subjects.name,
        subjectCode: subjects.code
      })
      .from(facultySubjectAssignments)
      .leftJoin(subjects, eq(facultySubjectAssignments.subjectId, subjects.id))
      .where(eq(facultySubjectAssignments.userId, userId));
      
      return res.status(200).json(assignments);
    } catch (error) {
      console.error("Error fetching faculty subject assignments:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
);

// List all faculty for a specific subject
facultyRouter.get("/subject/:subjectId/faculty", 
  requireAuth,
  requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), 
  async (req: Request, res: Response) => {
    try {
      const subjectId = parseInt(req.params.subjectId);
      
      // Get faculty assigned to this subject with user details
      const assignments = await db.select({
        assignmentId: facultySubjectAssignments.id,
        userId: facultySubjectAssignments.userId,
        subjectId: facultySubjectAssignments.subjectId,
        instituteId: facultySubjectAssignments.instituteId,
        createdAt: facultySubjectAssignments.createdAt,
        userName: users.name,
        userEmail: users.email,
        username: users.username
      })
      .from(facultySubjectAssignments)
      .leftJoin(users, eq(facultySubjectAssignments.userId, users.id))
      .where(eq(facultySubjectAssignments.subjectId, subjectId));
      
      return res.status(200).json(assignments);
    } catch (error) {
      console.error("Error fetching subject faculty assignments:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
);

// Assign subject to faculty
facultyRouter.post("/faculty/subject-assignment", 
  requireAuth,
  requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), 
  async (req: Request, res: Response) => {
    try {
      const { userId, subjectId, instituteId } = req.body;
      
      if (!userId || !subjectId || !instituteId) {
        return res.status(400).json({ message: "userId, subjectId, and instituteId are required" });
      }
      
      // Check if this assignment already exists
      const existing = await db.select()
        .from(facultySubjectAssignments)
        .where(
          and(
            eq(facultySubjectAssignments.userId, userId),
            eq(facultySubjectAssignments.subjectId, subjectId)
          )
        );
      
      if (existing.length > 0) {
        return res.status(409).json({ message: "This faculty is already assigned to this subject" });
      }
      
      // Create the assignment
      const assignment = await storage.assignSubjectToFaculty({
        userId,
        subjectId,
        instituteId,
        createdBy: req.user.id
      });
      
      return res.status(201).json(assignment);
    } catch (error) {
      console.error("Error assigning subject to faculty:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
);

// Remove subject assignment from faculty
facultyRouter.delete("/faculty/subject-assignment/:id", 
  requireAuth,
  requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), 
  async (req: Request, res: Response) => {
    try {
      const assignmentId = parseInt(req.params.id);
      
      // Check if the assignment exists
      const [existing] = await db.select()
        .from(facultySubjectAssignments)
        .where(eq(facultySubjectAssignments.id, assignmentId));
      
      if (!existing) {
        return res.status(404).json({ message: "Assignment not found" });
      }
      
      // Delete the assignment
      await storage.removeFacultySubjectAssignment(assignmentId);
      
      return res.status(200).json({ message: "Assignment removed successfully" });
    } catch (error) {
      console.error("Error removing faculty subject assignment:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
);

// List available subjects for a faculty to be assigned (filters out already assigned subjects)
facultyRouter.get("/faculty/:userId/available-subjects/:instituteId", 
  requireAuth,
  requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), 
  async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      const instituteId = parseInt(req.params.instituteId);
      
      // Get the subjects this faculty is already assigned to
      const assignedSubjects = await db.select({
        subjectId: facultySubjectAssignments.subjectId
      })
      .from(facultySubjectAssignments)
      .where(eq(facultySubjectAssignments.userId, userId));
      
      const assignedSubjectIds = assignedSubjects.map(a => a.subjectId);
      
      // Get all subjects from the institute that are not assigned to this faculty
      let query = db.select().from(subjects).where(eq(subjects.instituteId, instituteId));
      
      if (assignedSubjectIds.length > 0) {
        query = query.where(not(inArray(subjects.id, assignedSubjectIds)));
      }
      
      const availableSubjects = await query;
      
      return res.status(200).json(availableSubjects);
    } catch (error) {
      console.error("Error fetching available subjects:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
);