import nodemailer from 'nodemailer';
import { User, QuestionPaper, Institute, globalEmailSettings, instituteEmailSettings } from '@shared/schema';
import { db } from './db';
import { eq, and } from 'drizzle-orm';
import crypto from 'crypto';

// Simple decryption for stored passwords (matches encryption in email-settings-service.ts)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'qpg-email-key-2025-default-change-this';

function decrypt(encryptedText: string): string {
  if (!encryptedText) return '';
  try {
    const decipher = crypto.createDecipher('aes-192-cbc', ENCRYPTION_KEY);
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    console.error('Failed to decrypt password:', error);
    return '';
  }
}

// Email configuration interface
interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  from: {
    name: string;
    address: string;
  };
}

// Get email configuration from database
const getEmailConfig = async (instituteId?: number): Promise<EmailConfig | null> => {
  try {
    // First try to get institute-specific settings if institute ID is provided
    if (instituteId) {
      const [instituteConfig] = await db
        .select()
        .from(instituteEmailSettings)
        .where(and(
          eq(instituteEmailSettings.instituteId, instituteId),
          eq(instituteEmailSettings.isActive, true)
        ));

      if (instituteConfig && instituteConfig.smtpHost && instituteConfig.smtpUser && instituteConfig.smtpPassword) {
        return {
          host: instituteConfig.smtpHost,
          port: instituteConfig.smtpPort || 587,
          secure: instituteConfig.smtpSecure || false,
          auth: {
            user: instituteConfig.smtpUser,
            pass: decrypt(instituteConfig.smtpPassword)
          },
          from: {
            name: instituteConfig.fromName || 'QPG System',
            address: instituteConfig.fromEmail || instituteConfig.smtpUser
          }
        };
      }
    }

    // Fallback to global settings
    const [globalConfig] = await db
      .select()
      .from(globalEmailSettings)
      .where(eq(globalEmailSettings.isActive, true));

    if (globalConfig && globalConfig.smtpHost && globalConfig.smtpUser && globalConfig.smtpPassword) {
      return {
        host: globalConfig.smtpHost,
        port: globalConfig.smtpPort || 587,
        secure: globalConfig.smtpSecure || false,
        auth: {
          user: globalConfig.smtpUser,
          pass: decrypt(globalConfig.smtpPassword)
        },
        from: {
          name: globalConfig.fromName || 'QPG System',
          address: globalConfig.fromEmail || globalConfig.smtpUser
        }
      };
    }

    // Final fallback to environment variables
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      return {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        },
        from: {
          name: 'QPG System',
          address: process.env.SMTP_USER
        }
      };
    }

    return null;
  } catch (error) {
    console.error('Error getting email configuration:', error);
    return null;
  }
};

// Create transporter instance with database config
const createTransporter = async (instituteId?: number): Promise<nodemailer.Transporter | null> => {
  const config = await getEmailConfig(instituteId);
  if (!config) {
    console.error('No email configuration found');
    return null;
  }
  return nodemailer.createTransport(config);
};

// Email templates
const emailTemplates = {
  passwordReset: (resetLink: string, userName: string) => ({
    subject: 'Password Reset Request - Question Paper Generator',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #3b82f6; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background: #f9fafb; }
          .button { 
            display: inline-block; 
            background: #3b82f6; 
            color: white; 
            padding: 12px 30px; 
            text-decoration: none; 
            border-radius: 5px; 
            margin: 20px 0;
          }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset Request</h1>
          </div>
          <div class="content">
            <h2>Hello ${userName},</h2>
            <p>You have requested to reset your password for the Question Paper Generator system.</p>
            <p>Click the button below to reset your password:</p>
            <a href="${resetLink}" class="button">Reset Password</a>
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p><a href="${resetLink}">${resetLink}</a></p>
            <p><strong>This link will expire in 1 hour for security reasons.</strong></p>
            <p>If you didn't request this password reset, please ignore this email.</p>
          </div>
          <div class="footer">
            <p>Question Paper Generator System<br>
            This is an automated email, please do not reply.</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `Hello ${userName},\n\nYou have requested to reset your password for the Question Paper Generator system.\n\nClick this link to reset your password: ${resetLink}\n\nThis link will expire in 1 hour for security reasons.\n\nIf you didn't request this password reset, please ignore this email.\n\nQuestion Paper Generator System`
  }),

  paperPublished: (paper: QuestionPaper, institute: Institute, studentName: string) => ({
    subject: `New Quiz Available: ${paper.title}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New Quiz Available</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #10b981; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background: #f9fafb; }
          .quiz-info { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #10b981; }
          .button { 
            display: inline-block; 
            background: #10b981; 
            color: white; 
            padding: 12px 30px; 
            text-decoration: none; 
            border-radius: 5px; 
            margin: 20px 0;
          }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>New Quiz Available!</h1>
          </div>
          <div class="content">
            <h2>Hello ${studentName},</h2>
            <p>A new quiz has been published and is now available for you to take.</p>
            
            <div class="quiz-info">
              <h3>${paper.title}</h3>
              <p><strong>Description:</strong> ${paper.description || 'No description provided'}</p>
              <p><strong>Duration:</strong> ${paper.duration} minutes</p>
              <p><strong>Total Marks:</strong> ${paper.totalMarks}</p>
              <p><strong>Instructions:</strong> ${paper.instructions || 'Follow general quiz guidelines'}</p>
            </div>
            
            <p>Click the button below to access the quiz:</p>
            <a href="${process.env.APP_URL || 'http://localhost:5000'}/student/papers" class="button">Take Quiz</a>
            
            <p><strong>Important:</strong> Make sure you have a stable internet connection and sufficient time before starting the quiz.</p>
          </div>
          <div class="footer">
            <p>${institute.name}<br>
            Question Paper Generator System</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `Hello ${studentName},\n\nA new quiz "${paper.title}" has been published and is now available for you to take.\n\nDuration: ${paper.duration} minutes\nTotal Marks: ${paper.totalMarks}\n\nDescription: ${paper.description || 'No description provided'}\n\nInstructions: ${paper.instructions || 'Follow general quiz guidelines'}\n\nAccess the quiz at: ${process.env.APP_URL || 'http://localhost:5000'}/student/papers\n\n${institute.name}\nQuestion Paper Generator System`
  }),

  resultsAvailable: (paper: QuestionPaper, score: number, totalMarks: number, studentName: string, institute: Institute) => ({
    subject: `Quiz Results: ${paper.title}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Quiz Results</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #6366f1; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background: #f9fafb; }
          .result-box { 
            background: white; 
            padding: 30px; 
            margin: 20px 0; 
            border-radius: 8px; 
            text-align: center; 
            border: 2px solid #6366f1;
          }
          .score { font-size: 48px; font-weight: bold; color: #6366f1; }
          .percentage { font-size: 24px; color: #10b981; }
          .button { 
            display: inline-block; 
            background: #6366f1; 
            color: white; 
            padding: 12px 30px; 
            text-decoration: none; 
            border-radius: 5px; 
            margin: 20px 0;
          }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Quiz Results Available</h1>
          </div>
          <div class="content">
            <h2>Hello ${studentName},</h2>
            <p>Your results for the quiz "<strong>${paper.title}</strong>" are now available.</p>
            
            <div class="result-box">
              <div class="score">${score}/${totalMarks}</div>
              <div class="percentage">${Math.round((score / totalMarks) * 100)}%</div>
              <p>Quiz: ${paper.title}</p>
            </div>
            
            <p>Click the button below to view your detailed results and feedback:</p>
            <a href="${process.env.APP_URL || 'http://localhost:5000'}/student/analytics" class="button">View Detailed Results</a>
            
            <p>Keep up the great work and continue learning!</p>
          </div>
          <div class="footer">
            <p>${institute.name}<br>
            Question Paper Generator System</p>
          </div>
        </div>
      </div>
      </body>
      </html>
    `,
    text: `Hello ${studentName},\n\nYour results for the quiz "${paper.title}" are now available.\n\nScore: ${score}/${totalMarks} (${Math.round((score / totalMarks) * 100)}%)\n\nView your detailed results at: ${process.env.APP_URL || 'http://localhost:5000'}/student/analytics\n\nKeep up the great work!\n\n${institute.name}\nQuestion Paper Generator System`
  }),

  welcomeEmail: (user: User, institute: Institute, tempPassword?: string) => ({
    subject: `Welcome to ${institute.name} - Question Paper Generator`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #8b5cf6; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background: #f9fafb; }
          .credentials { 
            background: #fef3c7; 
            padding: 20px; 
            margin: 20px 0; 
            border-radius: 8px; 
            border-left: 4px solid #f59e0b;
          }
          .button { 
            display: inline-block; 
            background: #8b5cf6; 
            color: white; 
            padding: 12px 30px; 
            text-decoration: none; 
            border-radius: 5px; 
            margin: 20px 0;
          }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to Question Paper Generator</h1>
          </div>
          <div class="content">
            <h2>Hello ${user.name},</h2>
            <p>Welcome to the Question Paper Generator system at <strong>${institute.name}</strong>!</p>
            <p>Your account has been created with the role: <strong>${user.role}</strong></p>
            
            ${tempPassword ? `
            <div class="credentials">
              <h3>Your Login Credentials:</h3>
              <p><strong>Username:</strong> ${user.username}</p>
              <p><strong>Temporary Password:</strong> ${tempPassword}</p>
              <p><strong>Important:</strong> Please change your password after your first login for security.</p>
            </div>
            ` : ''}
            
            <p>Click the button below to access the system:</p>
            <a href="${process.env.APP_URL || 'http://localhost:5000'}/auth/login" class="button">Login to System</a>
            
            <h3>Getting Started:</h3>
            <ul>
              ${user.role === 'STUDENT' ? `
                <li>Browse available quizzes and exams</li>
                <li>Take practice tests to familiarize yourself</li>
                <li>Check your performance analytics</li>
              ` : user.role === 'FACULTY' ? `
                <li>Create and manage your question bank</li>
                <li>Generate papers from templates</li>
                <li>Monitor student performance</li>
              ` : `
                <li>Manage users and institute settings</li>
                <li>Oversee faculty assignments</li>
                <li>Monitor system analytics</li>
              `}
            </ul>
            
            <p>If you have any questions or need help, please contact your system administrator.</p>
          </div>
          <div class="footer">
            <p>${institute.name}<br>
            Question Paper Generator System</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `Hello ${user.name},\n\nWelcome to the Question Paper Generator system at ${institute.name}!\n\nYour account has been created with the role: ${user.role}\n\n${tempPassword ? `Your Login Credentials:\nUsername: ${user.username}\nTemporary Password: ${tempPassword}\n\nImportant: Please change your password after your first login for security.\n\n` : ''}Access the system at: ${process.env.APP_URL || 'http://localhost:5000'}/auth/login\n\nIf you have any questions, please contact your system administrator.\n\n${institute.name}\nQuestion Paper Generator System`
  }),

  paperReminder: (paper: QuestionPaper, institute: Institute, studentName: string, hoursLeft: number) => ({
    subject: `Reminder: Quiz "${paper.title}" - ${hoursLeft} hours remaining`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Quiz Reminder</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #f59e0b; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background: #f9fafb; }
          .warning-box { 
            background: #fef3c7; 
            padding: 20px; 
            margin: 20px 0; 
            border-radius: 8px; 
            border-left: 4px solid #f59e0b;
          }
          .button { 
            display: inline-block; 
            background: #f59e0b; 
            color: white; 
            padding: 12px 30px; 
            text-decoration: none; 
            border-radius: 5px; 
            margin: 20px 0;
          }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Quiz Reminder</h1>
          </div>
          <div class="content">
            <h2>Hello ${studentName},</h2>
            <p>This is a friendly reminder about an upcoming quiz deadline.</p>
            
            <div class="warning-box">
              <h3>⏰ ${hoursLeft} hours remaining</h3>
              <p><strong>Quiz:</strong> ${paper.title}</p>
              <p><strong>Duration:</strong> ${paper.duration} minutes</p>
              <p><strong>Total Marks:</strong> ${paper.totalMarks}</p>
            </div>
            
            <p>Don't miss out! Make sure to complete your quiz before the deadline.</p>
            
            <a href="${process.env.APP_URL || 'http://localhost:5000'}/student/papers" class="button">Take Quiz Now</a>
            
            <p><strong>Tips for success:</strong></p>
            <ul>
              <li>Ensure you have a stable internet connection</li>
              <li>Find a quiet environment</li>
              <li>Have all necessary materials ready</li>
              <li>Read all instructions carefully</li>
            </ul>
          </div>
          <div class="footer">
            <p>${institute.name}<br>
            Question Paper Generator System</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `Hello ${studentName},\n\nThis is a reminder about the quiz "${paper.title}".\n\n⏰ ${hoursLeft} hours remaining\n\nDuration: ${paper.duration} minutes\nTotal Marks: ${paper.totalMarks}\n\nDon't miss out! Complete your quiz at: ${process.env.APP_URL || 'http://localhost:5000'}/student/papers\n\nTips: Ensure stable internet, quiet environment, and read instructions carefully.\n\n${institute.name}\nQuestion Paper Generator System`
  })
};

// Email service functions
export const emailService = {
  // Test email configuration
  async testConnection(instituteId?: number): Promise<{ success: boolean; message: string }> {
    try {
      const transporter = await createTransporter(instituteId);
      if (!transporter) {
        return { success: false, message: 'No email configuration found' };
      }
      await transporter.verify();
      console.log('Email service connection verified successfully');
      return { success: true, message: 'Email connection successful' };
    } catch (error) {
      console.error('Email service connection failed:', error);
      return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Unknown error occurred' 
      };
    }
  },

  // Send password reset email
  async sendPasswordResetEmail(email: string, resetLink: string, userName: string, instituteId?: number): Promise<boolean> {
    try {
      const transporter = await createTransporter(instituteId);
      if (!transporter) {
        console.error('No email configuration found');
        return false;
      }
      
      const config = await getEmailConfig(instituteId);
      if (!config) {
        console.error('No email configuration found');
        return false;
      }
      
      const template = emailTemplates.passwordReset(resetLink, userName);
      
      await transporter.sendMail({
        from: `"${config.from.name}" <${config.from.address}>`,
        to: email,
        subject: template.subject,
        text: template.text,
        html: template.html
      });

      console.log(`Password reset email sent to ${email}`);
      return true;
    } catch (error) {
      console.error('Failed to send password reset email:', error);
      return false;
    }
  },

  // Send paper published notification
  async sendPaperPublishedEmail(
    studentEmails: string[], 
    paper: QuestionPaper, 
    institute: Institute, 
    studentNames: string[],
    instituteId?: number
  ): Promise<boolean> {
    try {
      const transporter = await createTransporter(instituteId);
      if (!transporter) {
        console.error('No email configuration found');
        return false;
      }
      
      const config = await getEmailConfig(instituteId);
      if (!config) {
        console.error('No email configuration found');
        return false;
      }
      
      // Send individual emails to maintain personalization
      const emailPromises = studentEmails.map(async (email, index) => {
        const studentName = studentNames[index] || 'Student';
        const template = emailTemplates.paperPublished(paper, institute, studentName);
        
        return transporter.sendMail({
          from: `"${institute.name}" <${config.from.address}>`,
          to: email,
          subject: template.subject,
          text: template.text,
          html: template.html
        });
      });

      await Promise.all(emailPromises);
      console.log(`Paper published emails sent to ${studentEmails.length} students`);
      return true;
    } catch (error) {
      console.error('Failed to send paper published emails:', error);
      return false;
    }
  },

  // Send results available notification
  async sendResultsAvailableEmail(
    email: string, 
    paper: QuestionPaper, 
    score: number, 
    totalMarks: number, 
    studentName: string, 
    institute: Institute,
    instituteId?: number
  ): Promise<boolean> {
    try {
      const transporter = await createTransporter(instituteId);
      if (!transporter) {
        console.error('No email configuration found');
        return false;
      }
      
      const config = await getEmailConfig(instituteId);
      if (!config) {
        console.error('No email configuration found');
        return false;
      }
      
      const template = emailTemplates.resultsAvailable(paper, score, totalMarks, studentName, institute);
      
      await transporter.sendMail({
        from: `"${institute.name}" <${config.from.address}>`,
        to: email,
        subject: template.subject,
        text: template.text,
        html: template.html
      });

      console.log(`Results email sent to ${email}`);
      return true;
    } catch (error) {
      console.error('Failed to send results email:', error);
      return false;
    }
  },

  // Send welcome email for new users
  async sendWelcomeEmail(
    user: User, 
    institute: Institute, 
    tempPassword?: string,
    instituteId?: number
  ): Promise<boolean> {
    try {
      const transporter = await createTransporter(instituteId);
      if (!transporter) {
        console.error('No email configuration found');
        return false;
      }
      
      const config = await getEmailConfig(instituteId);
      if (!config) {
        console.error('No email configuration found');
        return false;
      }
      
      const template = emailTemplates.welcomeEmail(user, institute, tempPassword);
      
      await transporter.sendMail({
        from: `"${institute.name}" <${config.from.address}>`,
        to: user.email,
        subject: template.subject,
        text: template.text,
        html: template.html
      });

      console.log(`Welcome email sent to ${user.email}`);
      return true;
    } catch (error) {
      console.error('Failed to send welcome email:', error);
      return false;
    }
  },

  // Send quiz reminder
  async sendQuizReminder(
    studentEmails: string[], 
    paper: QuestionPaper, 
    institute: Institute, 
    studentNames: string[], 
    hoursLeft: number,
    instituteId?: number
  ): Promise<boolean> {
    try {
      const transporter = await createTransporter(instituteId);
      if (!transporter) {
        console.error('No email configuration found');
        return false;
      }
      
      const config = await getEmailConfig(instituteId);
      if (!config) {
        console.error('No email configuration found');
        return false;
      }
      
      const emailPromises = studentEmails.map(async (email, index) => {
        const studentName = studentNames[index] || 'Student';
        const template = emailTemplates.paperReminder(paper, institute, studentName, hoursLeft);
        
        return transporter.sendMail({
          from: `"${institute.name}" <${config.from.address}>`,
          to: email,
          subject: template.subject,
          text: template.text,
          html: template.html
        });
      });

      await Promise.all(emailPromises);
      console.log(`Quiz reminder emails sent to ${studentEmails.length} students`);
      return true;
    } catch (error) {
      console.error('Failed to send quiz reminder emails:', error);
      return false;
    }
  },

  // Send custom email (for admin communications)
  async sendCustomEmail(
    emails: string[], 
    subject: string, 
    message: string, 
    institute: Institute,
    isHtml: boolean = false,
    instituteId?: number
  ): Promise<boolean> {
    try {
      const transporter = await createTransporter(instituteId);
      if (!transporter) {
        console.error('No email configuration found');
        return false;
      }
      
      const config = await getEmailConfig(instituteId);
      if (!config) {
        console.error('No email configuration found');
        return false;
      }
      
      const emailPromises = emails.map(email => {
        return transporter.sendMail({
          from: `"${institute.name}" <${config.from.address}>`,
          to: email,
          subject: subject,
          text: isHtml ? undefined : message,
          html: isHtml ? message : undefined
        });
      });

      await Promise.all(emailPromises);
      console.log(`Custom emails sent to ${emails.length} recipients`);
      return true;
    } catch (error) {
      console.error('Failed to send custom emails:', error);
      return false;
    }
  },

  // Send generic email
  async sendEmail(options: {
    to: string;
    from: string;
    subject: string;
    text?: string;
    html?: string;
    instituteId?: number;
  }): Promise<{ success: boolean; message: string }> {
    try {
      const transporter = await createTransporter(options.instituteId);
      if (!transporter) {
        return { success: false, message: 'No email configuration found' };
      }
      await transporter.sendMail(options);
      console.log(`Email sent successfully to ${options.to}`);
      return { success: true, message: 'Email sent successfully' };
    } catch (error) {
      console.error('Failed to send email:', error);
      return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Failed to send email' 
      };
    }
  }
};

export default emailService;