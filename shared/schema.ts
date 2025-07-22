import { pgTable, text, serial, integer, boolean, timestamp, json, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enum values for various fields
export const USER_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  INSTITUTE_ADMIN: "INSTITUTE_ADMIN",
  FACULTY: "FACULTY",
  REVIEWER: "REVIEWER",
  STUDENT: "STUDENT"
} as const;

export const QUESTION_TYPES = {
  MCQ_SINGLE: "MCQ_SINGLE",
  MCQ_MULTIPLE: "MCQ_MULTIPLE",
  SHORT_ANSWER: "SHORT_ANSWER",
  LONG_ANSWER: "LONG_ANSWER",
  ASSERTION_REASON: "ASSERTION_REASON",
  MATCH_FOLLOWING: "MATCH_FOLLOWING",
  FILL_BLANKS: "FILL_BLANKS"
} as const;

export const DIFFICULTY_LEVELS = {
  EASY: "EASY",
  MEDIUM: "MEDIUM",
  HARD: "HARD"
} as const;

export const PAPER_STATUS = {
  DRAFT: "DRAFT",
  PENDING_REVIEW: "PENDING_REVIEW",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED"
} as const;

// Define institutes table
export const institutes = pgTable("institutes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  logoUrl: text("logo_url"),
  subdomain: text("subdomain").notNull().unique(),
  address: text("address"),
  contactEmail: text("contact_email").notNull(),
  contactPhone: text("contact_phone"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  settings: json("settings").$type<{
    headerText?: string;
    footerText?: string;
    primaryColor?: string;
    secondaryColor?: string;
    watermarkText?: string;
    examNameTemplate?: string;
  }>()
});

// Define users table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  instituteId: integer("institute_id").references(() => institutes.id),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").$type<keyof typeof USER_ROLES>().notNull(),
  isActive: boolean("is_active").default(true),
  resetPasswordToken: text("reset_password_token"),
  resetPasswordExpires: timestamp("reset_password_expires"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  lastLoginAt: timestamp("last_login_at")
});

// Define subjects table
export const subjects = pgTable("subjects", {
  id: serial("id").primaryKey(),
  instituteId: integer("institute_id").references(() => institutes.id),
  name: text("name").notNull(),
  code: text("code").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Define chapters table
export const chapters = pgTable("chapters", {
  id: serial("id").primaryKey(),
  subjectId: integer("subject_id").references(() => subjects.id).notNull(),
  name: text("name").notNull(),
  code: text("code").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Define topics table
export const topics = pgTable("topics", {
  id: serial("id").primaryKey(),
  chapterId: integer("chapter_id").references(() => chapters.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Define questions table
export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  instituteId: integer("institute_id").references(() => institutes.id).notNull(),
  subjectId: integer("subject_id").references(() => subjects.id).notNull(),
  chapterId: integer("chapter_id").references(() => chapters.id),
  topicId: integer("topic_id").references(() => topics.id),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  type: text("type").$type<keyof typeof QUESTION_TYPES>().notNull(),
  difficulty: text("difficulty").$type<keyof typeof DIFFICULTY_LEVELS>().notNull(),
  marks: integer("marks").notNull(),
  content: text("content").notNull(),
  options: json("options").$type<{
    choices?: { id: string; text: string; isCorrect: boolean }[];
    matchItems?: { left: string; right: string }[];
    correctAnswers?: string[];
    solution?: string;
  }>().notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  usageCount: integer("usage_count").default(0)
});

// Define question_papers table
export const questionPapers = pgTable("question_papers", {
  id: serial("id").primaryKey(),
  instituteId: integer("institute_id").references(() => institutes.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  examDate: timestamp("exam_date"),
  duration: integer("duration").notNull(), // in minutes
  totalMarks: integer("total_marks").notNull(),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  reviewedBy: integer("reviewed_by").references(() => users.id),
  status: text("status").$type<keyof typeof PAPER_STATUS>().default("DRAFT"),
  instructions: text("instructions"),
  subjectId: integer("subject_id").references(() => subjects.id),
  templateId: integer("template_id").references(() => paperTemplates.id),
  paperPdfUrl: text("paper_pdf_url"),
  answerKeyPdfUrl: text("answer_key_pdf_url"),
  solutionPdfUrl: text("solution_pdf_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  settings: json("settings").$type<{
    headerText?: string;
    footerText?: string;
    watermarkText?: string;
    difficultyDistribution?: { EASY: number; MEDIUM: number; HARD: number };
    typeDistribution?: Record<keyof typeof QUESTION_TYPES, number>;
    randomize?: boolean;
    showMarks?: boolean;
  }>()
});

// Define paper_questions junction table
export const paperQuestions = pgTable("paper_questions", {
  id: serial("id").primaryKey(),
  paperId: integer("paper_id").references(() => questionPapers.id).notNull(),
  questionId: integer("question_id").references(() => questions.id).notNull(),
  sectionName: text("section_name"),
  questionNumber: integer("question_number"),
  marks: integer("marks").notNull(),
  createdAt: timestamp("created_at").defaultNow()
});

// Define paper_templates table
export const paperTemplates = pgTable("paper_templates", {
  id: serial("id").primaryKey(),
  instituteId: integer("institute_id").references(() => institutes.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  subjectId: integer("subject_id").references(() => subjects.id),
  duration: integer("duration").notNull(),
  totalMarks: integer("total_marks").notNull(),
  settings: json("settings").$type<{
    headerText?: string;
    footerText?: string;
    watermarkText?: string;
    difficultyDistribution?: { EASY: number; MEDIUM: number; HARD: number };
    typeDistribution?: Record<keyof typeof QUESTION_TYPES, number>;
    instructions?: string;
    selectedQuestions?: number[]; // Add support for storing selectedQuestions in templates
    sections?: { name: string, marks: number, questionTypes: (keyof typeof QUESTION_TYPES)[] }[];
  }>().notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Define activities table for analytics
export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  instituteId: integer("institute_id").references(() => institutes.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  action: text("action").notNull(),
  details: json("details"),
  timestamp: timestamp("timestamp").defaultNow()
});

// Insert schemas using drizzle-zod
export const insertInstituteSchema = createInsertSchema(institutes).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  isActive: true,
  resetPasswordToken: true,
  resetPasswordExpires: true,
  createdAt: true,
  updatedAt: true,
  lastLoginAt: true
});

export const insertSubjectSchema = createInsertSchema(subjects).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertChapterSchema = createInsertSchema(chapters).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertTopicSchema = createInsertSchema(topics).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertQuestionSchema = createInsertSchema(questions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  usageCount: true
});

export const insertQuestionPaperSchema = createInsertSchema(questionPapers).omit({
  id: true,
  reviewedBy: true,
  paperPdfUrl: true,
  answerKeyPdfUrl: true,
  solutionPdfUrl: true,
  createdAt: true,
  updatedAt: true
});

export const insertPaperQuestionSchema = createInsertSchema(paperQuestions).omit({
  id: true,
  createdAt: true
});

export const insertPaperTemplateSchema = createInsertSchema(paperTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true
}).extend({
  createdBy: z.number({
    required_error: "createdBy is required",
    invalid_type_error: "createdBy must be a number"
  })
});

export const insertActivitySchema = createInsertSchema(activities).omit({
  id: true,
  timestamp: true
});

// Export types for use in application
export type Institute = typeof institutes.$inferSelect;
export type InsertInstitute = z.infer<typeof insertInstituteSchema>;

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Subject = typeof subjects.$inferSelect;
export type InsertSubject = z.infer<typeof insertSubjectSchema>;

export type Chapter = typeof chapters.$inferSelect;
export type InsertChapter = z.infer<typeof insertChapterSchema>;

export type Topic = typeof topics.$inferSelect;
export type InsertTopic = z.infer<typeof insertTopicSchema>;

export type Question = typeof questions.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;

export type QuestionPaper = typeof questionPapers.$inferSelect;
export type InsertQuestionPaper = z.infer<typeof insertQuestionPaperSchema>;

export type PaperQuestion = typeof paperQuestions.$inferSelect;
export type InsertPaperQuestion = z.infer<typeof insertPaperQuestionSchema>;

export type PaperTemplate = typeof paperTemplates.$inferSelect;
export type InsertPaperTemplate = z.infer<typeof insertPaperTemplateSchema>;

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;

// Student quiz/exam related schemas
export const studentAttempts = pgTable("student_attempts", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => users.id),
  paperId: integer("paper_id").notNull().references(() => questionPapers.id),
  instituteId: integer("institute_id").notNull().references(() => institutes.id),
  status: text("status", { enum: ["STARTED", "IN_PROGRESS", "COMPLETED", "TIMED_OUT"] }).notNull().default("STARTED"),
  startTime: timestamp("start_time").notNull().defaultNow(),
  endTime: timestamp("end_time"),
  totalScore: integer("total_score"),
  maxScore: integer("max_score").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const studentResponses = pgTable("student_responses", {
  id: serial("id").primaryKey(),
  attemptId: integer("attempt_id").notNull().references(() => studentAttempts.id),
  questionId: integer("question_id").notNull().references(() => questions.id),
  response: text("response"),
  isCorrect: boolean("is_correct"),
  score: integer("score"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertStudentAttemptSchema = createInsertSchema(studentAttempts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStudentResponseSchema = createInsertSchema(studentResponses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type StudentAttempt = typeof studentAttempts.$inferSelect;
export type InsertStudentAttempt = z.infer<typeof insertStudentAttemptSchema>;

export type StudentResponse = typeof studentResponses.$inferSelect;
export type InsertStudentResponse = z.infer<typeof insertStudentResponseSchema>;

// Faculty Subject Assignment table
export const facultySubjectAssignments = pgTable("faculty_subject_assignments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  subjectId: integer("subject_id").notNull().references(() => subjects.id),
  instituteId: integer("institute_id").notNull().references(() => institutes.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
});

export const insertFacultySubjectAssignmentSchema = createInsertSchema(facultySubjectAssignments).omit({
  id: true,
  createdAt: true,
});

export type FacultySubjectAssignment = typeof facultySubjectAssignments.$inferSelect;
export type InsertFacultySubjectAssignment = z.infer<typeof insertFacultySubjectAssignmentSchema>;

// Email notifications table for scheduler tracking
export const emailNotifications = pgTable("email_notifications", {
  id: serial("id").primaryKey(),
  paperId: integer("paper_id").notNull().references(() => questionPapers.id),
  studentId: integer("student_id").notNull().references(() => users.id),
  notificationType: text("notification_type", { enum: ["quiz_live", "reminder_24h", "reminder_1h"] }).notNull(),
  sentAt: timestamp("sent_at").notNull().defaultNow(),
  emailAddress: text("email_address").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertEmailNotificationSchema = createInsertSchema(emailNotifications).omit({
  id: true,
  createdAt: true,
});

export type EmailNotification = typeof emailNotifications.$inferSelect;
export type InsertEmailNotification = z.infer<typeof insertEmailNotificationSchema>;

// Export email settings
export * from "./email-settings-schema";
