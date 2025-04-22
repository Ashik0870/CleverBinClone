import { 
  activities, chapters, institutes, paperQuestions, paperTemplates, 
  questionPapers, questions, subjects, topics, type User, type Institute,
  type InsertUser, type InsertInstitute, type Subject, type InsertSubject,
  type Chapter, type InsertChapter, type Topic, type InsertTopic,
  type Question, type InsertQuestion, type QuestionPaper, type InsertQuestionPaper,
  type PaperTemplate, type InsertPaperTemplate, type PaperQuestion, type InsertPaperQuestion,
  type Activity, type InsertActivity, users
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
}

export const storage = new DatabaseStorage();
