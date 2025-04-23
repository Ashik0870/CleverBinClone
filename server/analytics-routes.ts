import { Router, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { storage } from "./storage";
import { 
  USER_ROLES,
  users,
  studentAttempts,
  studentResponses,
  questionPapers,
  subjects
} from "@shared/schema";
import { requireAuth, requireRole, requireInstituteAccess } from "./auth";

const router = Router();

// Set up protected routes - except for specific paths
router.use((req, res, next) => {
  // Skip authentication for specific auth routes
  if (req.path.startsWith('/auth/request-reset') || 
      req.path.startsWith('/auth/reset-password')) {
    return next();
  }
  
  // For all other routes, require authentication
  requireAuth(req, res, next);
});

// Get overall analytics for an institute (admin and faculty only)
router.get("/analytics/institute/:instituteId", requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), requireInstituteAccess, async (req: Request, res: Response) => {
  try {
    const instituteId = parseInt(req.params.instituteId);
    
    const performance = await storage.getStudentPerformanceByInstitute(instituteId);
    
    return res.status(200).json(performance);
  } catch (error) {
    console.error("Error fetching institute analytics:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Get analytics for a specific paper (admin and faculty only)
router.get("/analytics/paper/:paperId", requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req: Request, res: Response) => {
  try {
    const paperId = parseInt(req.params.paperId);
    
    // Check if paper exists
    const paper = await storage.getQuestionPaper(paperId);
    if (!paper) {
      return res.status(404).json({ message: "Paper not found" });
    }
    
    // Check if user has access to this institute's papers (except super admin)
    if (req.user.role !== USER_ROLES.SUPER_ADMIN && req.user.instituteId !== paper.instituteId) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const performance = await storage.getStudentPerformanceByPaper(paperId);
    
    return res.status(200).json(performance);
  } catch (error) {
    console.error("Error fetching paper analytics:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Get analytics for a specific student (admin and faculty only)
router.get("/analytics/student/:studentId", requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req: Request, res: Response) => {
  try {
    const studentId = parseInt(req.params.studentId);
    
    // Check if student exists
    const student = await storage.getUser(studentId);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    
    // Check if student is actually a student
    if (student.role !== USER_ROLES.STUDENT) {
      return res.status(400).json({ message: "User is not a student" });
    }
    
    // Check if user has access to this institute's students (except super admin)
    if (req.user.role !== USER_ROLES.SUPER_ADMIN && req.user.instituteId !== student.instituteId) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const performance = await storage.getStudentPerformance(studentId);
    
    // Add student info to response
    return res.status(200).json({
      ...performance,
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        instituteId: student.instituteId
      }
    });
  } catch (error) {
    console.error("Error fetching student analytics:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Get overall analytics dashboard data (for institute admins and super admins)
router.get("/analytics/dashboard/:instituteId", requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), requireInstituteAccess, async (req: Request, res: Response) => {
  try {
    const instituteId = parseInt(req.params.instituteId);
    
    // Get total students
    const students = await db.select()
      .from(users)
      .where(eq(users.instituteId, instituteId))
      .where(eq(users.role, USER_ROLES.STUDENT));
      
    const totalStudents = students.length;
    
    // Get total papers
    const papers = await db.select()
      .from(questionPapers)
      .where(eq(questionPapers.instituteId, instituteId));
      
    const totalPapers = papers.length;
    
    // Get total attempts
    const attempts = await db.select()
      .from(studentAttempts)
      .where(eq(studentAttempts.instituteId, instituteId));
      
    const totalAttempts = attempts.length;
    const completedAttempts = attempts.filter(a => a.status === "COMPLETED").length;
    const averageAttemptCompletionRate = totalAttempts > 0 ? (completedAttempts / totalAttempts) * 100 : 0;
    
    // Calculate overall performance
    const totalScore = attempts.reduce((sum, a) => sum + (a.totalScore || 0), 0);
    const totalMaxScore = attempts.reduce((sum, a) => sum + a.maxScore, 0);
    const averagePerformance = totalMaxScore > 0 ? (totalScore / totalMaxScore) * 100 : 0;
    
    // Get recent attempts
    const recentAttempts = await db.select({
      id: studentAttempts.id,
      studentId: studentAttempts.studentId,
      paperId: studentAttempts.paperId,
      status: studentAttempts.status,
      startTime: studentAttempts.startTime,
      endTime: studentAttempts.endTime,
      totalScore: studentAttempts.totalScore,
      maxScore: studentAttempts.maxScore
    })
    .from(studentAttempts)
    .where(eq(studentAttempts.instituteId, instituteId))
    .orderBy(studentAttempts.startTime);
    
    // Get related students
    const studentIds = [...new Set(recentAttempts.map(a => a.studentId))];
    const studentDetails = studentIds.length > 0 ?
      await db.select({
        id: users.id,
        name: users.name,
        email: users.email
      })
      .from(users)
      .where(db.inArray(users.id, studentIds)) :
      [];
      
    // Get related papers
    const paperIds = [...new Set(recentAttempts.map(a => a.paperId))];
    const paperDetails = paperIds.length > 0 ?
      await db.select({
        id: questionPapers.id,
        title: questionPapers.title,
        subjectId: questionPapers.subjectId
      })
      .from(questionPapers)
      .where(db.inArray(questionPapers.id, paperIds)) :
      [];
      
    // Get subject details
    const subjectIds = [...new Set(paperDetails.map(p => p.subjectId))];
    const subjectDetails = subjectIds.length > 0 ?
      await db.select({
        id: subjects.id,
        name: subjects.name
      })
      .from(subjects)
      .where(db.inArray(subjects.id, subjectIds)) :
      [];
      
    // Map related data to attempts
    const recentAttemptsWithDetails = recentAttempts.map(attempt => {
      const student = studentDetails.find(s => s.id === attempt.studentId);
      const paper = paperDetails.find(p => p.id === attempt.paperId);
      const subject = paper ? subjectDetails.find(s => s.id === paper.subjectId) : null;
      
      return {
        ...attempt,
        studentName: student?.name || 'Unknown Student',
        paperTitle: paper?.title || 'Unknown Paper',
        subjectName: subject?.name || 'Unknown Subject',
        percentage: attempt.maxScore > 0 ? ((attempt.totalScore || 0) / attempt.maxScore) * 100 : 0
      };
    });
    
    // Performance by subject
    const subjectPerformance = subjectIds.map(subjectId => {
      const subjectPapers = paperDetails.filter(p => p.subjectId === subjectId);
      const subjectPaperIds = subjectPapers.map(p => p.id);
      const subjectAttempts = attempts.filter(a => subjectPaperIds.includes(a.paperId));
      
      const totalScore = subjectAttempts.reduce((sum, a) => sum + (a.totalScore || 0), 0);
      const maxScore = subjectAttempts.reduce((sum, a) => sum + a.maxScore, 0);
      const averageScore = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
      
      const subject = subjectDetails.find(s => s.id === subjectId);
      
      return {
        subjectId,
        subjectName: subject?.name || 'Unknown Subject',
        totalAttempts: subjectAttempts.length,
        averageScore,
      };
    });
    
    return res.status(200).json({
      totalStudents,
      totalPapers,
      totalAttempts,
      completedAttempts,
      averageAttemptCompletionRate,
      averagePerformance,
      recentAttempts: recentAttemptsWithDetails.slice(0, 10),
      subjectPerformance
    });
  } catch (error) {
    console.error("Error fetching dashboard analytics:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Faculty grading of short answer questions
router.post("/analytics/grade/:responseId", requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req: Request, res: Response) => {
  try {
    const responseId = parseInt(req.params.responseId);
    
    const { score, isCorrect } = req.body;
    
    // Validate input
    if (score === undefined || typeof score !== 'number') {
      return res.status(400).json({ message: "Score is required and must be a number" });
    }
    
    if (isCorrect === undefined || typeof isCorrect !== 'boolean') {
      return res.status(400).json({ message: "isCorrect is required and must be a boolean" });
    }
    
    // Get response
    const response = await db.select()
      .from(studentResponses)
      .where(eq(studentResponses.id, responseId))
      .limit(1);
      
    if (response.length === 0) {
      return res.status(404).json({ message: "Response not found" });
    }
    
    const studentResponse = response[0];
    
    // Get attempt to check permissions
    const attempt = await storage.getStudentAttempt(studentResponse.attemptId);
    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }
    
    // Check if user has access to this institute (except super admin)
    if (req.user.role !== USER_ROLES.SUPER_ADMIN && req.user.instituteId !== attempt.instituteId) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    // Update response with grade
    const updatedResponse = await storage.updateStudentResponse(responseId, {
      score,
      isCorrect
    });
    
    // Update total score in the attempt
    const allResponses = await storage.listStudentResponses(attempt.id);
    const totalScore = allResponses.reduce((sum, r) => sum + (r.score || 0), 0);
    
    const updatedAttempt = await storage.updateStudentAttempt(attempt.id, {
      totalScore
    });
    
    // Log grading activity
    await storage.logActivity({
      userId: req.user.id,
      instituteId: attempt.instituteId,
      action: "GRADED_RESPONSE",
      details: { 
        responseId,
        questionId: studentResponse.questionId,
        studentId: attempt.studentId,
        score,
        isCorrect
      }
    });
    
    return res.status(200).json({
      response: updatedResponse,
      attempt: updatedAttempt
    });
  } catch (error) {
    console.error("Error grading response:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export { router as analyticsRouter };