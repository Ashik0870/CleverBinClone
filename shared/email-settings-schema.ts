import { pgTable, serial, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Global email settings table (for system-wide emails)
export const globalEmailSettings = pgTable("global_email_settings", {
  id: serial("id").primaryKey(),
  provider: text("provider").notNull().default("smtp"), // smtp, sendgrid, etc
  smtpHost: text("smtp_host"),
  smtpPort: integer("smtp_port").default(587),
  smtpSecure: boolean("smtp_secure").default(false),
  smtpUser: text("smtp_user"),
  smtpPassword: text("smtp_password"), // Encrypted
  fromEmail: text("from_email").notNull(),
  fromName: text("from_name").notNull().default("QPG System"),
  apiKey: text("api_key"), // For services like SendGrid
  isActive: boolean("is_active").default(true),
  testEmail: text("test_email"), // Email for testing connections
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Institute-specific email settings table
export const instituteEmailSettings = pgTable("institute_email_settings", {
  id: serial("id").primaryKey(),
  instituteId: integer("institute_id").notNull(),
  provider: text("provider").notNull().default("smtp"),
  smtpHost: text("smtp_host"),
  smtpPort: integer("smtp_port").default(587),
  smtpSecure: boolean("smtp_secure").default(false),
  smtpUser: text("smtp_user"),
  smtpPassword: text("smtp_password"), // Encrypted
  fromEmail: text("from_email").notNull(),
  fromName: text("from_name").notNull(),
  apiKey: text("api_key"),
  isActive: boolean("is_active").default(true),
  testEmail: text("test_email"),
  useGlobalFallback: boolean("use_global_fallback").default(true), // Fallback to global settings if this fails
  emailTemplates: jsonb("email_templates"), // Custom email templates
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Email templates table for customization
export const emailTemplates = pgTable("email_templates", {
  id: serial("id").primaryKey(),
  instituteId: integer("institute_id"), // null for global templates
  templateType: text("template_type").notNull(), // welcome, paper_published, quiz_reminder, etc
  subject: text("subject").notNull(),
  htmlContent: text("html_content").notNull(),
  textContent: text("text_content"),
  variables: jsonb("variables"), // Available template variables
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Schema validation
export const insertGlobalEmailSettingsSchema = createInsertSchema(globalEmailSettings, {
  smtpPort: z.number().min(1).max(65535).optional(),
  fromEmail: z.string().email(),
  testEmail: z.string().email().optional(),
});

export const insertInstituteEmailSettingsSchema = createInsertSchema(instituteEmailSettings, {
  smtpPort: z.number().min(1).max(65535).optional(),
  fromEmail: z.string().email(),
  testEmail: z.string().email().optional(),
  instituteId: z.number().min(1),
});

export const insertEmailTemplateSchema = createInsertSchema(emailTemplates, {
  templateType: z.enum(['welcome', 'paper_published', 'quiz_reminder', 'password_reset', 'custom']),
  subject: z.string().min(1),
  htmlContent: z.string().min(1),
});

// Types
export type GlobalEmailSettings = typeof globalEmailSettings.$inferSelect;
export type InsertGlobalEmailSettings = z.infer<typeof insertGlobalEmailSettingsSchema>;

export type InstituteEmailSettings = typeof instituteEmailSettings.$inferSelect;
export type InsertInstituteEmailSettings = z.infer<typeof insertInstituteEmailSettingsSchema>;

export type EmailTemplate = typeof emailTemplates.$inferSelect;
export type InsertEmailTemplate = z.infer<typeof insertEmailTemplateSchema>;

// Email providers enum
export const EMAIL_PROVIDERS = {
  SMTP: 'smtp',
  SENDGRID: 'sendgrid',
  MAILGUN: 'mailgun',
  SES: 'ses',
} as const;

export type EmailProvider = typeof EMAIL_PROVIDERS[keyof typeof EMAIL_PROVIDERS];