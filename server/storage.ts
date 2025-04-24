import { 
  activities, chapters, institutes, paperQuestions, paperTemplates, 
  questionPapers, questions, subjects, topics, type User, type Institute,
  type InsertUser, type InsertInstitute, type Subject, type InsertSubject,
  type Chapter, type InsertChapter, type Topic, type InsertTopic,
  type Question, type InsertQuestion, type QuestionPaper, type InsertQuestionPaper,
  type PaperTemplate, type InsertPaperTemplate, type PaperQuestion, type InsertPaperQuestion,
  type Activity, type InsertActivity, users, USER_ROLES, studentAttempts, studentResponses,
  type StudentAttempt, type InsertStudentAttempt, type StudentResponse, type InsertStudentResponse,
  facultySubjectAssignments, type FacultySubjectAssignment, type InsertFacultySubjectAssignment
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, inArray } from "drizzle-orm";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, userData: Partial<User>): Promise<User | undefined>;
  listUsers(instituteId?: number): Promise<User[]>;
  
  // Faculty subject assignments
  assignSubjectToFaculty(assignment: InsertFacultySubjectAssignment): Promise<FacultySubjectAssignment>;
  removeFacultySubjectAssignment(id: number): Promise<void>;
  getFacultySubjectAssignments(userId: number): Promise<FacultySubjectAssignment[]>;
  getSubjectFacultyAssignments(subjectId: number): Promise<FacultySubjectAssignment[]>;
  
  // Institute methods
  getInstitute(id: number): Promise<Institute | undefined>;
  getInstituteBySubdomain(subdomain: string): Promise<Institute | undefined>;
  createInstitute(institute: InsertInstitute): Promise<Institute>;
  updateInstitute(id: number, instituteData: Partial<Institute>): Promise<Institute | undefined>;
  listInstitutes(): Promise<Institute[]>;
  
  // Subject methods
  getSubject(id: number): Promise<Subject | undefined>;
  createSubject(subject: InsertSubject): Promise<Subject>;
  listSubjects(instituteId: number): Promise<Subject[]>;
  
  // Chapter methods
  getChapter(id: number): Promise<Chapter | undefined>;
  createChapter(chapter: InsertChapter): Promise<Chapter>;
  listChapters(subjectId: number): Promise<Chapter[]>;
  
  // Topic methods
  getTopic(id: number): Promise<Topic | undefined>;
  createTopic(topic: InsertTopic): Promise<Topic>;
  listTopics(chapterId: number): Promise<Topic[]>;
  
  // Question methods
  getQuestion(id: number): Promise<Question | undefined>;
  createQuestion(question: InsertQuestion): Promise<Question>;
  updateQuestion(id: number, questionData: Partial<Question>): Promise<Question | undefined>;
  listQuestions(filters: { instituteId?: number, subjectId?: number, chapterId?: number, topicId?: number, type?: string, difficulty?: string }): Promise<Question[]>;
  
  // Question Paper methods
  getQuestionPaper(id: number): Promise<QuestionPaper | undefined>;
  createQuestionPaper(paper: InsertQuestionPaper): Promise<QuestionPaper>;
  updateQuestionPaper(id: number, paperData: Partial<QuestionPaper>): Promise<QuestionPaper | undefined>;
  listQuestionPapers(filters: { instituteId?: number, subjectId?: number, status?: string }): Promise<QuestionPaper[]>;
  
  // Paper Question methods
  addQuestionToPaper(paperQuestion: InsertPaperQuestion): Promise<PaperQuestion>;
  listPaperQuestions(paperId: number): Promise<PaperQuestion[]>;
  
  // Paper Template methods
  getPaperTemplate(id: number): Promise<PaperTemplate | undefined>;
  createPaperTemplate(template: InsertPaperTemplate): Promise<PaperTemplate>;
  listPaperTemplates(instituteId: number): Promise<PaperTemplate[]>;
  
  // Activity methods
  logActivity(activity: InsertActivity): Promise<Activity>;
  listActivities(filters: { instituteId?: number, userId?: number, limit?: number }): Promise<Activity[]>;
  
  // Student Quiz/Exam methods
  createStudentAttempt(attempt: InsertStudentAttempt): Promise<StudentAttempt>;
  getStudentAttempt(id: number): Promise<StudentAttempt | undefined>;
  updateStudentAttempt(id: number, attemptData: Partial<StudentAttempt>): Promise<StudentAttempt | undefined>;
  listStudentAttempts(filters: { studentId?: number, paperId?: number, instituteId?: number, status?: string }): Promise<StudentAttempt[]>;
  
  // Student Response methods
  createStudentResponse(response: InsertStudentResponse): Promise<StudentResponse>;
  updateStudentResponse(id: number, responseData: Partial<StudentResponse>): Promise<StudentResponse | undefined>;
  listStudentResponses(attemptId: number): Promise<StudentResponse[]>;
  
  // Analytics methods
  getStudentPerformance(studentId: number): Promise<any>;
  getStudentPerformanceByInstitute(instituteId: number): Promise<any>;
  getStudentPerformanceByPaper(paperId: number): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(userData).returning();
    return user;
  }

  async updateUser(id: number, userData: Partial<User>): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ ...userData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async listUsers(instituteId?: number): Promise<User[]> {
    let query = db.select().from(users);
    if (instituteId) {
      query = query.where(eq(users.instituteId, instituteId));
    }
    return query;
  }
  
  // Faculty Subject Assignment methods
  async assignSubjectToFaculty(assignment: InsertFacultySubjectAssignment): Promise<FacultySubjectAssignment> {
    const [result] = await db.insert(facultySubjectAssignments).values(assignment).returning();
    return result;
  }
  
  async removeFacultySubjectAssignment(id: number): Promise<void> {
    await db.delete(facultySubjectAssignments).where(eq(facultySubjectAssignments.id, id));
  }
  
  async getFacultySubjectAssignments(userId: number): Promise<FacultySubjectAssignment[]> {
    return db.select()
      .from(facultySubjectAssignments)
      .where(eq(facultySubjectAssignments.userId, userId));
  }
  
  async getSubjectFacultyAssignments(subjectId: number): Promise<FacultySubjectAssignment[]> {
    return db.select()
      .from(facultySubjectAssignments)
      .where(eq(facultySubjectAssignments.subjectId, subjectId));
  }

  // Institute methods
  async getInstitute(id: number): Promise<Institute | undefined> {
    const [institute] = await db.select().from(institutes).where(eq(institutes.id, id));
    return institute;
  }

  async getInstituteBySubdomain(subdomain: string): Promise<Institute | undefined> {
    const [institute] = await db.select().from(institutes).where(eq(institutes.subdomain, subdomain));
    return institute;
  }

  async createInstitute(instituteData: InsertInstitute): Promise<Institute> {
    const [institute] = await db.insert(institutes).values(instituteData).returning();
    return institute;
  }

  async updateInstitute(id: number, instituteData: Partial<Institute>): Promise<Institute | undefined> {
    const [updatedInstitute] = await db
      .update(institutes)
      .set({ ...instituteData, updatedAt: new Date() })
      .where(eq(institutes.id, id))
      .returning();
    return updatedInstitute;
  }

  async listInstitutes(): Promise<Institute[]> {
    return db.select().from(institutes);
  }

  // Subject methods
  async getSubject(id: number): Promise<Subject | undefined> {
    const [subject] = await db.select().from(subjects).where(eq(subjects.id, id));
    return subject;
  }

  async createSubject(subjectData: InsertSubject): Promise<Subject> {
    const [subject] = await db.insert(subjects).values(subjectData).returning();
    return subject;
  }

  async listSubjects(instituteId: number): Promise<Subject[]> {
    return db.select().from(subjects).where(eq(subjects.instituteId, instituteId));
  }

  // Chapter methods
  async getChapter(id: number): Promise<Chapter | undefined> {
    const [chapter] = await db.select().from(chapters).where(eq(chapters.id, id));
    return chapter;
  }

  async createChapter(chapterData: InsertChapter): Promise<Chapter> {
    const [chapter] = await db.insert(chapters).values(chapterData).returning();
    return chapter;
  }

  async listChapters(subjectId: number): Promise<Chapter[]> {
    return db.select().from(chapters).where(eq(chapters.subjectId, subjectId));
  }

  // Topic methods
  async getTopic(id: number): Promise<Topic | undefined> {
    const [topic] = await db.select().from(topics).where(eq(topics.id, id));
    return topic;
  }

  async createTopic(topicData: InsertTopic): Promise<Topic> {
    const [topic] = await db.insert(topics).values(topicData).returning();
    return topic;
  }

  async listTopics(chapterId: number): Promise<Topic[]> {
    return db.select().from(topics).where(eq(topics.chapterId, chapterId));
  }

  // Question methods
  async getQuestion(id: number): Promise<Question | undefined> {
    const [question] = await db.select().from(questions).where(eq(questions.id, id));
    return question;
  }

  async createQuestion(questionData: InsertQuestion): Promise<Question> {
    const [question] = await db.insert(questions).values(questionData).returning();
    return question;
  }

  async updateQuestion(id: number, questionData: Partial<Question>): Promise<Question | undefined> {
    const [updatedQuestion] = await db
      .update(questions)
      .set({ ...questionData, updatedAt: new Date() })
      .where(eq(questions.id, id))
      .returning();
    return updatedQuestion;
  }

  async listQuestions(filters: { 
    instituteId?: number, 
    subjectId?: number, 
    chapterId?: number, 
    topicId?: number,
    type?: string,
    difficulty?: string
  }): Promise<Question[]> {
    let query = db.select().from(questions);
    
    if (filters.instituteId) {
      query = query.where(eq(questions.instituteId, filters.instituteId));
    }
    
    if (filters.subjectId) {
      query = query.where(eq(questions.subjectId, filters.subjectId));
    }
    
    if (filters.chapterId) {
      query = query.where(eq(questions.chapterId, filters.chapterId));
    }
    
    if (filters.topicId) {
      query = query.where(eq(questions.topicId, filters.topicId));
    }
    
    if (filters.type) {
      query = query.where(eq(questions.type, filters.type));
    }
    
    if (filters.difficulty) {
      query = query.where(eq(questions.difficulty, filters.difficulty));
    }
    
    return query;
  }

  // Question Paper methods
  async getQuestionPaper(id: number): Promise<QuestionPaper | undefined> {
    const [paper] = await db.select().from(questionPapers).where(eq(questionPapers.id, id));
    return paper;
  }

  async createQuestionPaper(paperData: InsertQuestionPaper): Promise<QuestionPaper> {
    const [paper] = await db.insert(questionPapers).values(paperData).returning();
    return paper;
  }

  async updateQuestionPaper(id: number, paperData: Partial<QuestionPaper>): Promise<QuestionPaper | undefined> {
    const [updatedPaper] = await db
      .update(questionPapers)
      .set({ ...paperData, updatedAt: new Date() })
      .where(eq(questionPapers.id, id))
      .returning();
    return updatedPaper;
  }

  async listQuestionPapers(filters: { 
    instituteId?: number, 
    subjectId?: number,
    status?: string
  }): Promise<QuestionPaper[]> {
    let query = db.select().from(questionPapers);
    
    if (filters.instituteId) {
      query = query.where(eq(questionPapers.instituteId, filters.instituteId));
    }
    
    if (filters.subjectId) {
      query = query.where(eq(questionPapers.subjectId, filters.subjectId));
    }
    
    if (filters.status) {
      query = query.where(eq(questionPapers.status, filters.status));
    }
    
    query = query.orderBy(desc(questionPapers.createdAt));
    
    return query;
  }

  // Paper Question methods
  async addQuestionToPaper(paperQuestionData: InsertPaperQuestion): Promise<PaperQuestion> {
    const [paperQuestion] = await db.insert(paperQuestions).values(paperQuestionData).returning();
    return paperQuestion;
  }

  async listPaperQuestions(paperId: number): Promise<PaperQuestion[]> {
    return db.select().from(paperQuestions).where(eq(paperQuestions.paperId, paperId));
  }

  // Paper Template methods
  async getPaperTemplate(id: number): Promise<PaperTemplate | undefined> {
    const [template] = await db.select().from(paperTemplates).where(eq(paperTemplates.id, id));
    return template;
  }

  async createPaperTemplate(templateData: InsertPaperTemplate): Promise<PaperTemplate> {
    const [template] = await db.insert(paperTemplates).values(templateData).returning();
    return template;
  }

  async listPaperTemplates(instituteId: number): Promise<PaperTemplate[]> {
    return db.select().from(paperTemplates).where(eq(paperTemplates.instituteId, instituteId));
  }

  // Activity methods
  async logActivity(activityData: InsertActivity): Promise<Activity> {
    const [activity] = await db.insert(activities).values(activityData).returning();
    return activity;
  }

  async listActivities(filters: { 
    instituteId?: number, 
    userId?: number,
    limit?: number
  }): Promise<Activity[]> {
    let query = db.select().from(activities);
    
    if (filters.instituteId) {
      query = query.where(eq(activities.instituteId, filters.instituteId));
    }
    
    if (filters.userId) {
      query = query.where(eq(activities.userId, filters.userId));
    }
    
    query = query.orderBy(desc(activities.timestamp));
    
    if (filters.limit) {
      query = query.limit(filters.limit);
    }
    
    return query;
  }
  
  // Student Quiz/Exam methods
  async createStudentAttempt(attemptData: InsertStudentAttempt): Promise<StudentAttempt> {
    const [attempt] = await db.insert(studentAttempts).values(attemptData).returning();
    return attempt;
  }
  
  async getStudentAttempt(id: number): Promise<StudentAttempt | undefined> {
    const [attempt] = await db.select().from(studentAttempts).where(eq(studentAttempts.id, id));
    return attempt;
  }
  
  async updateStudentAttempt(id: number, attemptData: Partial<StudentAttempt>): Promise<StudentAttempt | undefined> {
    const [updatedAttempt] = await db
      .update(studentAttempts)
      .set({ ...attemptData, updatedAt: new Date() })
      .where(eq(studentAttempts.id, id))
      .returning();
    return updatedAttempt;
  }
  
  async listStudentAttempts(filters: { 
    studentId?: number, 
    paperId?: number, 
    instituteId?: number,
    status?: string
  }): Promise<StudentAttempt[]> {
    let query = db.select().from(studentAttempts);
    
    if (filters.studentId) {
      query = query.where(eq(studentAttempts.studentId, filters.studentId));
    }
    
    if (filters.paperId) {
      query = query.where(eq(studentAttempts.paperId, filters.paperId));
    }
    
    if (filters.instituteId) {
      query = query.where(eq(studentAttempts.instituteId, filters.instituteId));
    }
    
    if (filters.status) {
      query = query.where(eq(studentAttempts.status, filters.status));
    }
    
    query = query.orderBy(desc(studentAttempts.startTime));
    
    return query;
  }
  
  // Student Response methods
  async createStudentResponse(responseData: InsertStudentResponse): Promise<StudentResponse> {
    const [response] = await db.insert(studentResponses).values(responseData).returning();
    return response;
  }
  
  async updateStudentResponse(id: number, responseData: Partial<StudentResponse>): Promise<StudentResponse | undefined> {
    const [updatedResponse] = await db
      .update(studentResponses)
      .set({ ...responseData, updatedAt: new Date() })
      .where(eq(studentResponses.id, id))
      .returning();
    return updatedResponse;
  }
  
  async listStudentResponses(attemptId: number): Promise<StudentResponse[]> {
    return db.select().from(studentResponses).where(eq(studentResponses.attemptId, attemptId));
  }
  
  // Analytics methods for student performance
  async getStudentPerformance(studentId: number): Promise<any> {
    try {
      // Get all completed attempts by the student
      const attempts = await db.select()
        .from(studentAttempts)
        .where(and(
          eq(studentAttempts.studentId, studentId),
          eq(studentAttempts.status, "COMPLETED")
        ));
      
      if (attempts.length === 0) {
        return {
          totalAttempts: 0,
          averageScore: 0,
          subjects: [],
          recentAttempts: []
        };
      }
      
      // Calculate overall stats
      const totalAttempts = attempts.length;
      const totalScore = attempts.reduce((sum, attempt) => sum + (attempt.totalScore || 0), 0);
      const totalMaxScore = attempts.reduce((sum, attempt) => sum + attempt.maxScore, 0);
      const averageScore = totalMaxScore > 0 ? (totalScore / totalMaxScore) * 100 : 0;
      
      // Get paper details for each attempt
      const attemptIds = attempts.map(attempt => attempt.id);
      const paperIds = attempts.map(attempt => attempt.paperId);
      
      // Get papers
      const papers = await db.select()
        .from(questionPapers)
        .where(inArray(questionPapers.id, paperIds));
        
      // Get subject IDs from papers
      const subjectIds = [...new Set(papers.map(paper => paper.subjectId))];
      
      // Get subjects
      const subjectData = await db.select()
        .from(subjects)
        .where(inArray(subjects.id, subjectIds));
        
      // Get responses for analytics by question type
      const responses = await db.select()
        .from(studentResponses)
        .where(inArray(studentResponses.attemptId, attemptIds));
        
      // Get question IDs from responses
      const questionIds = responses.map(response => response.questionId);
      
      // Get questions to analyze by type
      const questionData = await db.select()
        .from(questions)
        .where(inArray(questions.id, questionIds));
        
      // Map questions by ID for easier access
      const questionsById = Object.fromEntries(
        questionData.map(q => [q.id, q])
      );
      
      // Analyze performance by subject
      const subjectPerformance = subjectIds.map(subjectId => {
        const subjectPapers = papers.filter(p => p.subjectId === subjectId);
        const subjectPaperIds = subjectPapers.map(p => p.id);
        const subjectAttempts = attempts.filter(a => subjectPaperIds.includes(a.paperId));
        
        const totalScore = subjectAttempts.reduce((sum, a) => sum + (a.totalScore || 0), 0);
        const maxScore = subjectAttempts.reduce((sum, a) => sum + a.maxScore, 0);
        const averageScore = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
        
        const subject = subjectData.find(s => s.id === subjectId);
        
        return {
          subjectId,
          subjectName: subject?.name || 'Unknown Subject',
          totalAttempts: subjectAttempts.length,
          averageScore,
        };
      });
      
      // Analyze performance by question type
      const typePerformance = {};
      responses.forEach(response => {
        const question = questionsById[response.questionId];
        if (!question) return;
        
        const type = question.type;
        if (!typePerformance[type]) {
          typePerformance[type] = {
            total: 0,
            correct: 0,
            percentage: 0
          };
        }
        
        typePerformance[type].total++;
        if (response.isCorrect) {
          typePerformance[type].correct++;
        }
      });
      
      // Calculate percentages
      Object.keys(typePerformance).forEach(type => {
        const data = typePerformance[type];
        data.percentage = data.total > 0 ? (data.correct / data.total) * 100 : 0;
      });
      
      // Get recent attempts with more details
      const recentAttempts = attempts.slice(0, 5).map(attempt => {
        const paper = papers.find(p => p.id === attempt.paperId);
        const subject = paper ? subjectData.find(s => s.id === paper.subjectId) : null;
        
        return {
          id: attempt.id,
          paperId: attempt.paperId,
          paperTitle: paper?.title || 'Unknown Paper',
          subjectName: subject?.name || 'Unknown Subject',
          date: attempt.endTime || attempt.startTime,
          score: attempt.totalScore || 0,
          maxScore: attempt.maxScore,
          percentage: attempt.maxScore > 0 ? ((attempt.totalScore || 0) / attempt.maxScore) * 100 : 0
        };
      });
      
      return {
        totalAttempts,
        averageScore,
        subjects: subjectPerformance,
        questionTypes: typePerformance,
        recentAttempts
      };
    } catch (error) {
      console.error("Error in getStudentPerformance:", error);
      return {
        totalAttempts: 0,
        averageScore: 0,
        subjects: [],
        questionTypes: {},
        recentAttempts: [],
        error: "Failed to fetch student performance"
      };
    }
  }
  
  async getStudentPerformanceByInstitute(instituteId: number): Promise<any> {
    // Get all students from the institute
    const instituteStudents = await db.select()
      .from(users)
      .where(and(
        eq(users.instituteId, instituteId),
        eq(users.role, USER_ROLES.STUDENT)
      ));
      
    if (instituteStudents.length === 0) {
      return {
        totalStudents: 0,
        totalAttempts: 0,
        averageScore: 0,
        studentPerformance: []
      };
    }
    
    const studentIds = instituteStudents.map(student => student.id);
    
    // Get all completed attempts by institute students
    const attempts = await db.select()
      .from(studentAttempts)
      .where(and(
        inArray(studentAttempts.studentId, studentIds),
        eq(studentAttempts.status, "COMPLETED")
      ));
      
    if (attempts.length === 0) {
      return {
        totalStudents: instituteStudents.length,
        totalAttempts: 0,
        averageScore: 0,
        studentPerformance: []
      };
    }
    
    // Calculate overall stats
    const totalAttempts = attempts.length;
    const totalScore = attempts.reduce((sum, attempt) => sum + (attempt.totalScore || 0), 0);
    const totalMaxScore = attempts.reduce((sum, attempt) => sum + attempt.maxScore, 0);
    const averageScore = totalMaxScore > 0 ? (totalScore / totalMaxScore) * 100 : 0;
    
    // Analyze performance by student
    const studentPerformance = [];
    for (const student of instituteStudents) {
      const studentAttempts = attempts.filter(a => a.studentId === student.id);
      if (studentAttempts.length === 0) continue;
      
      const totalScore = studentAttempts.reduce((sum, a) => sum + (a.totalScore || 0), 0);
      const maxScore = studentAttempts.reduce((sum, a) => sum + a.maxScore, 0);
      const averageScore = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
      
      studentPerformance.push({
        studentId: student.id,
        studentName: student.name,
        totalAttempts: studentAttempts.length,
        averageScore,
      });
    }
    
    // Sort by average score (descending)
    studentPerformance.sort((a, b) => b.averageScore - a.averageScore);
    
    return {
      totalStudents: instituteStudents.length,
      totalAttempts,
      averageScore,
      studentPerformance
    };
  }
  
  async getStudentPerformanceByPaper(paperId: number): Promise<any> {
    // Get the question paper
    const [paper] = await db.select().from(questionPapers).where(eq(questionPapers.id, paperId));
    if (!paper) {
      return {
        paperTitle: 'Unknown Paper',
        totalAttempts: 0,
        averageScore: 0,
        attempts: []
      };
    }
    
    // Get completed attempts for this paper
    const attempts = await db.select()
      .from(studentAttempts)
      .where(and(
        eq(studentAttempts.paperId, paperId),
        eq(studentAttempts.status, "COMPLETED")
      ));
      
    if (attempts.length === 0) {
      return {
        paperTitle: paper.title,
        totalAttempts: 0,
        averageScore: 0,
        attempts: []
      };
    }
    
    // Calculate overall stats
    const totalAttempts = attempts.length;
    const totalScore = attempts.reduce((sum, attempt) => sum + (attempt.totalScore || 0), 0);
    const totalMaxScore = attempts.reduce((sum, attempt) => sum + attempt.maxScore, 0);
    const averageScore = totalMaxScore > 0 ? (totalScore / totalMaxScore) * 100 : 0;
    
    // Get student IDs for these attempts
    const studentIds = attempts.map(attempt => attempt.studentId);
    
    // Get student details
    const students = await db.select()
      .from(users)
      .where(inArray(users.id, studentIds));
      
    // Map students by ID for easier access
    const studentsById = Object.fromEntries(
      students.map(s => [s.id, s])
    );
    
    // Add student details to attempts
    const attemptsWithDetails = attempts.map(attempt => {
      const student = studentsById[attempt.studentId];
      return {
        id: attempt.id,
        studentId: attempt.studentId,
        studentName: student?.name || 'Unknown Student',
        startTime: attempt.startTime,
        endTime: attempt.endTime,
        score: attempt.totalScore || 0,
        maxScore: attempt.maxScore,
        percentage: attempt.maxScore > 0 ? ((attempt.totalScore || 0) / attempt.maxScore) * 100 : 0
      };
    });
    
    // Sort by score (descending)
    attemptsWithDetails.sort((a, b) => b.percentage - a.percentage);
    
    return {
      paperTitle: paper.title,
      totalAttempts,
      averageScore,
      attempts: attemptsWithDetails
    };
  }
}

export const storage = new DatabaseStorage();
