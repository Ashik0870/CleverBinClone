import { Router, Request, Response } from "express";
import { eq, inArray, sql } from "drizzle-orm";
import { db } from "./db";
import { storage } from "./storage";
import { 
  insertStudentAttemptSchema, 
  insertStudentResponseSchema, 
  studentAttempts,
  studentResponses,
  questionPapers,
  questions
} from "@shared/schema";
import { requireAuth } from "./auth";

const router = Router();

// Set up protected routes - except for specific paths
router.use((req, res, next) => {
  // Skip authentication for specific paths
  if (req.path.startsWith('/auth/request-reset') || 
      req.path.startsWith('/auth/reset-password')) {
    return next();
  }
  
  // For all other student routes, require authentication
  requireAuth(req, res, next);
});

// Get available papers for student
router.get("/student/papers", async (req: Request, res: Response) => {
  try {
    const student = req.user;
    if (!student) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (student.role !== "STUDENT") {
      return res.status(403).json({ message: "Access denied" });
    }
    
    // Get available papers from the student's institute
    const papers = await db.select()
      .from(questionPapers)
      .where(eq(questionPapers.instituteId, student.instituteId))
      .orderBy(questionPapers.createdAt);
      
    return res.status(200).json({ papers });
  } catch (error) {
    console.error("Error fetching student papers:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Get paper details (excluding answers)
router.get("/student/papers/:id", async (req: Request, res: Response) => {
  try {
    const student = req.user;
    if (!student) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (student.role !== "STUDENT") {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const paperId = parseInt(req.params.id);
    
    // Get paper details
    const paper = await storage.getQuestionPaper(paperId);
    if (!paper) {
      return res.status(404).json({ message: "Paper not found" });
    }
    
    // Check if paper belongs to student's institute
    if (paper.instituteId !== student.instituteId) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    // Get paper questions (WITHOUT answers)
    const paperQuestions = await storage.listPaperQuestions(paperId);
    const questionIds = paperQuestions.map(pq => pq.questionId);
    
    // Get question details
    let questionDetails = [];
    if (questionIds.length > 0) {
      questionDetails = await db.select()
        .from(questions)
        .where(eq(questions.instituteId, student.instituteId))
        .where(inArray(questions.id, questionIds));
    }
    
    // Map questions with section and order info
    const questionsWithMetadata = paperQuestions.map(pq => {
      const questionDetail = questionDetails.find(q => q.id === pq.questionId);
      return {
        ...questionDetail,
        sectionName: pq.sectionName || "Main", // Use sectionName instead of sectionId, default to "Main"
        questionNumber: pq.questionNumber // Use questionNumber instead of order
      };
    });
    
    // Group questions by section name
    const sections = {};
    questionsWithMetadata.forEach(q => {
      const sectionKey = q.sectionName || "Main";
      if (!sections[sectionKey]) {
        sections[sectionKey] = [];
      }
      sections[sectionKey].push(q);
    });
    
    // Sort questions within each section by questionNumber
    Object.values(sections).forEach((sectionQuestions: any) => {
      sectionQuestions.sort((a: any, b: any) => (a.questionNumber || 0) - (b.questionNumber || 0));
    });
    
    return res.status(200).json({
      paper,
      sections
    });
  } catch (error) {
    console.error("Error fetching paper details:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Start a new attempt
router.post("/student/attempts", async (req: Request, res: Response) => {
  try {
    const student = req.user;
    if (!student) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (student.role !== "STUDENT") {
      return res.status(403).json({ message: "Access denied" });
    }
    
    // Only need paperId from request, will add other fields manually
    const { paperId } = req.body;
    if (!paperId || typeof paperId !== 'number') {
      return res.status(400).json({ message: "Invalid request data", errors: "Paper ID is required" });
    }
    
    // We'll build the full attempt data with the required fields
    
    // Check if paperId is valid
    const paper = await storage.getQuestionPaper(paperId);
    if (!paper) {
      return res.status(404).json({ message: "Paper not found" });
    }
    
    // Check if paper belongs to student's institute
    if (paper.instituteId !== student.instituteId) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    // Create new attempt with all required fields
    const attempt = await storage.createStudentAttempt({
      paperId,
      studentId: student.id,
      instituteId: student.instituteId,
      maxScore: paper.totalMarks,
      status: "STARTED"
    });
    
    // Log activity
    await storage.logActivity({
      userId: student.id,
      instituteId: student.instituteId,
      action: "STARTED_EXAM",
      details: { paperId: paper.id, paperTitle: paper.title }
    });
    
    return res.status(201).json({ attempt });
  } catch (error) {
    console.error("Error creating attempt:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Get attempt details
router.get("/student/attempts/:id", async (req: Request, res: Response) => {
  try {
    const student = req.user;
    if (!student) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (student.role !== "STUDENT") {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const attemptId = parseInt(req.params.id);
    
    // Get attempt details
    const attempt = await storage.getStudentAttempt(attemptId);
    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }
    
    // Check if attempt belongs to student
    if (attempt.studentId !== student.id) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    // Get responses for this attempt
    const responses = await storage.listStudentResponses(attemptId);
    
    return res.status(200).json({
      attempt,
      responses
    });
  } catch (error) {
    console.error("Error fetching attempt details:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Submit a response for a question
router.post("/student/responses", async (req: Request, res: Response) => {
  try {
    const student = req.user;
    if (!student) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (student.role !== "STUDENT") {
      return res.status(403).json({ message: "Access denied" });
    }
    
    // Validate request body
    const parseResult = insertStudentResponseSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ message: "Invalid request data", errors: parseResult.error.format() });
    }
    
    const responseData = parseResult.data;
    
    // Check if attempt exists and belongs to student
    const attempt = await storage.getStudentAttempt(responseData.attemptId);
    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }
    
    if (attempt.studentId !== student.id) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    // Check if attempt is still in progress
    if (attempt.status !== "STARTED" && attempt.status !== "IN_PROGRESS") {
      return res.status(400).json({ message: "Cannot submit response for a completed attempt" });
    }
    
    // Check if question is valid
    const question = await storage.getQuestion(responseData.questionId);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    
    // Check if there's an existing response for this question in this attempt
    const existingResponses = await storage.listStudentResponses(attempt.id);
    const existingResponse = existingResponses.find(r => r.questionId === responseData.questionId);
    
    let response;
    if (existingResponse) {
      // Update existing response
      response = await storage.updateStudentResponse(existingResponse.id, {
        response: responseData.response,
        // Don't update isCorrect or score here - will be done on submission
      });
    } else {
      // Create new response
      response = await storage.createStudentResponse(responseData);
    }
    
    // Update attempt status to in progress if it was just started
    if (attempt.status === "STARTED") {
      await storage.updateStudentAttempt(attempt.id, {
        status: "IN_PROGRESS"
      });
    }
    
    return res.status(201).json({ response });
  } catch (error) {
    console.error("Error submitting response:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Submit the entire attempt (finish the quiz/exam)
router.post("/student/attempts/:id/submit", async (req: Request, res: Response) => {
  try {
    const student = req.user;
    if (!student) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (student.role !== "STUDENT") {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const attemptId = parseInt(req.params.id);
    
    // Get attempt details
    const attempt = await storage.getStudentAttempt(attemptId);
    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }
    
    // Check if attempt belongs to student
    if (attempt.studentId !== student.id) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    // Check if attempt is still in progress
    if (attempt.status !== "STARTED" && attempt.status !== "IN_PROGRESS") {
      return res.status(400).json({ message: "Cannot submit a completed attempt" });
    }
    
    // Get paper details
    const paper = await storage.getQuestionPaper(attempt.paperId);
    if (!paper) {
      return res.status(404).json({ message: "Paper not found" });
    }
    
    // Get paper questions with correct answers
    const paperQuestions = await storage.listPaperQuestions(attempt.paperId);
    const questionIds = paperQuestions.map(pq => pq.questionId);
    
    // Get all questions with correct answers
    let questionDetails = [];
    if (questionIds.length > 0) {
      questionDetails = await db.select()
        .from(questions)
        .where(inArray(questions.id, questionIds));
    }
      
    // Map questions by ID for easier lookup
    const questionsById = Object.fromEntries(
      questionDetails.map(q => [q.id, q])
    );
    
    // Get student responses
    const responses = await storage.listStudentResponses(attemptId);
    
    // Calculate score based on responses
    let totalScore = 0;
    
    // Process and grade each response
    for (const response of responses) {
      const question = questionsById[response.questionId];
      if (!question) continue;
      
      let isCorrect = false;
      let score = 0;
      
      if (question.type === "MCQ_SINGLE") {
        isCorrect = response.response === question.correctOption;
        score = isCorrect ? question.marks : 0;
      } else if (question.type === "TRUE_FALSE") {
        isCorrect = response.response === question.correctOption;
        score = isCorrect ? question.marks : 0;
      } else if (question.type === "FILL_IN_BLANK") {
        // For fill in blank, do a case-insensitive match
        isCorrect = response.response.toLowerCase() === question.answer.toLowerCase();
        score = isCorrect ? question.marks : 0;
      } else if (question.type === "SHORT_ANSWER") {
        // For short answer, mark as needs review - faculty will grade this later
        isCorrect = null; // null means needs review
        score = null;    // null means needs review
      }
      
      // Update the response with the score and correctness
      await storage.updateStudentResponse(response.id, {
        isCorrect,
        score
      });
      
      // Add to total score if the question was auto-graded
      if (score !== null) {
        totalScore += score;
      }
    }
    
    // Update the attempt as completed
    const updatedAttempt = await storage.updateStudentAttempt(attempt.id, {
      status: "COMPLETED",
      endTime: new Date(),
      totalScore
    });
    
    // Log activity
    await storage.logActivity({
      userId: student.id,
      instituteId: student.instituteId,
      action: "COMPLETED_EXAM",
      details: { 
        paperId: paper.id, 
        paperTitle: paper.title,
        score: totalScore,
        maxScore: paper.totalMarks
      }
    });
    
    return res.status(200).json({ 
      attempt: updatedAttempt,
      totalScore,
      maxScore: attempt.maxScore,
      percentage: (totalScore / attempt.maxScore) * 100
    });
  } catch (error) {
    console.error("Error submitting attempt:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Get student's performance analytics
router.get("/student/analytics", async (req: Request, res: Response) => {
  try {
    const student = req.user;
    if (!student) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (student.role !== "STUDENT") {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const performance = await storage.getStudentPerformance(student.id);
    
    return res.status(200).json(performance);
  } catch (error) {
    console.error("Error fetching student analytics:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// List all attempts by the student
router.get("/student/attempts", async (req: Request, res: Response) => {
  try {
    const student = req.user;
    if (!student) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (student.role !== "STUDENT") {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const attempts = await storage.listStudentAttempts({
      studentId: student.id
    });
    
    // Get paper details for each attempt
    const paperIds = [...new Set(attempts.map(a => a.paperId))];
    const papers = paperIds.length > 0 ? 
      await db.select().from(questionPapers).where(inArray(questionPapers.id, paperIds)) : 
      [];
    
    // Map attempts with paper details
    const attemptsWithDetails = attempts.map(attempt => {
      const paper = papers.find(p => p.id === attempt.paperId);
      return {
        ...attempt,
        paperTitle: paper?.title || 'Unknown Paper',
        paperSubjectId: paper?.subjectId
      };
    });
    
    return res.status(200).json({ attempts: attemptsWithDetails });
  } catch (error) {
    console.error("Error listing student attempts:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export { router as studentRouter };