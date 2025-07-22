import { CronJob } from 'cron';
import { db } from './db';
import { questionPapers, users, studentAttempts, emailNotifications } from '@shared/schema';
import { eq, and, lte, gte, isNull, notInArray } from 'drizzle-orm';
import { emailService } from './email-service';

export interface EmailNotificationRecord {
  id?: number;
  paperId: number;
  studentId: number;
  notificationType: 'quiz_live' | 'reminder_24h' | 'reminder_1h';
  sentAt: Date;
  emailAddress: string;
}

class SchedulerService {
  private jobs: CronJob[] = [];

  constructor() {
    this.initializeJobs();
  }

  private initializeJobs() {
    // Check for new live quizzes every 5 minutes
    const liveQuizJob = new CronJob('*/5 * * * *', async () => {
      await this.sendLiveQuizNotifications();
    });

    // Check for 24-hour reminders every hour
    const reminderJob = new CronJob('0 * * * *', async () => {
      await this.send24HourReminders();
    });

    // Check for 1-hour reminders every 10 minutes
    const urgentReminderJob = new CronJob('*/10 * * * *', async () => {
      await this.send1HourReminders();
    });

    this.jobs = [liveQuizJob, reminderJob, urgentReminderJob];
  }

  start() {
    console.log('📅 Starting email scheduler service...');
    this.jobs.forEach(job => job.start());
    console.log('✅ Email scheduler service started');
  }

  stop() {
    console.log('⏸️ Stopping email scheduler service...');
    this.jobs.forEach(job => job.stop());
    console.log('✅ Email scheduler service stopped');
  }

  // Send notifications when quizzes go live
  private async sendLiveQuizNotifications() {
    try {
      const now = new Date();
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

      // Find quizzes that became live in the last 5 minutes
      const liveQuizzes = await db
        .select()
        .from(questionPapers)
        .where(
          and(
            eq(questionPapers.status, 'APPROVED'),
            gte(questionPapers.createdAt, fiveMinutesAgo),
            lte(questionPapers.createdAt, now)
          )
        );

      for (const quiz of liveQuizzes) {
        await this.notifyStudentsQuizLive(quiz);
      }
    } catch (error) {
      console.error('Error sending live quiz notifications:', error);
    }
  }

  // Send 24-hour reminder emails
  private async send24HourReminders() {
    try {
      const reminderTime = new Date();
      reminderTime.setHours(reminderTime.getHours() + 24);

      // Find quizzes ending in approximately 24 hours
      const upcomingQuizzes = await db
        .select()
        .from(questionPapers)
        .where(
          and(
            eq(questionPapers.status, 'APPROVED'),
            gte(questionPapers.createdAt, new Date()),
            lte(questionPapers.createdAt, new Date(reminderTime.getTime() + 60 * 60 * 1000)), // 1 hour window
            gte(questionPapers.createdAt, new Date(reminderTime.getTime() - 60 * 60 * 1000))
          )
        );

      for (const quiz of upcomingQuizzes) {
        await this.sendReminderEmails(quiz, 'reminder_24h');
      }
    } catch (error) {
      console.error('Error sending 24-hour reminders:', error);
    }
  }

  // Send 1-hour reminder emails
  private async send1HourReminders() {
    try {
      const reminderTime = new Date();
      reminderTime.setHours(reminderTime.getHours() + 1);

      // Find quizzes ending in approximately 1 hour
      const urgentQuizzes = await db
        .select()
        .from(questionPapers)
        .where(
          and(
            eq(questionPapers.status, 'APPROVED'),
            gte(questionPapers.createdAt, new Date()),
            lte(questionPapers.createdAt, new Date(reminderTime.getTime() + 15 * 60 * 1000)), // 15 minute window
            gte(questionPapers.createdAt, new Date(reminderTime.getTime() - 15 * 60 * 1000))
          )
        );

      for (const quiz of urgentQuizzes) {
        await this.sendReminderEmails(quiz, 'reminder_1h');
      }
    } catch (error) {
      console.error('Error sending 1-hour reminders:', error);
    }
  }

  // Notify students when a quiz goes live
  private async notifyStudentsQuizLive(quiz: any) {
    try {
      // Get students who haven't received this notification yet
      const alreadyNotified = await db
        .select({ studentId: emailNotifications.studentId })
        .from(emailNotifications)
        .where(
          and(
            eq(emailNotifications.paperId, quiz.id),
            eq(emailNotifications.notificationType, 'quiz_live')
          )
        );

      const notifiedIds = alreadyNotified.map(n => n.studentId);

      let students;
      if (notifiedIds.length > 0) {
        students = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email
          })
          .from(users)
          .where(
            and(
              eq(users.role, 'STUDENT'),
              eq(users.instituteId, quiz.instituteId),
              eq(users.isActive, true),
              notInArray(users.id, notifiedIds)
            )
          );
      } else {
        students = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email
          })
          .from(users)
          .where(
            and(
              eq(users.role, 'STUDENT'),
              eq(users.instituteId, quiz.instituteId),
              eq(users.isActive, true)
            )
          );
      }

      if (students.length === 0) return;

      // Send email to each student
      for (const student of students) {
        try {
          const emailSent = await emailService.sendEmail({
            to: student.email,
            from: '"Question Paper Generator" <noreply@qpg.com>',
            subject: `🔔 Quiz Now Live: ${quiz.title}`,
            html: this.generateQuizLiveEmail(student.name, quiz),
            instituteId: quiz.instituteId
          });

          if (emailSent.success) {
            // Record the notification
            await db.insert(emailNotifications).values({
              paperId: quiz.id,
              studentId: student.id,
              notificationType: 'quiz_live',
              sentAt: new Date(),
              emailAddress: student.email
            });
          }
        } catch (error) {
          console.error(`Failed to send live quiz notification to ${student.email}:`, error);
        }
      }

      console.log(`📧 Sent live quiz notifications for "${quiz.title}" to ${students.length} students`);
    } catch (error) {
      console.error('Error in notifyStudentsQuizLive:', error);
    }
  }

  // Send reminder emails to students who haven't completed the quiz
  private async sendReminderEmails(quiz: any, notificationType: 'reminder_24h' | 'reminder_1h') {
    try {
      // Get students who have already attempted the quiz
      const attemptedStudents = await db
        .select({ studentId: studentAttempts.studentId })
        .from(studentAttempts)
        .where(eq(studentAttempts.paperId, quiz.id));

      const attemptedIds = attemptedStudents.map(a => a.studentId);

      // Get students who have already received this type of notification
      const alreadyNotified = await db
        .select({ studentId: emailNotifications.studentId })
        .from(emailNotifications)
        .where(
          and(
            eq(emailNotifications.paperId, quiz.id),
            eq(emailNotifications.notificationType, notificationType)
          )
        );

      const notifiedIds = alreadyNotified.map(n => n.studentId);
      const excludeIds = [...attemptedIds, ...notifiedIds];

      // Get eligible students (active, not attempted, not already notified)
      let students;
      if (excludeIds.length > 0) {
        students = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email
          })
          .from(users)
          .where(
            and(
              eq(users.role, 'STUDENT'),
              eq(users.instituteId, quiz.instituteId),
              eq(users.isActive, true),
              notInArray(users.id, excludeIds)
            )
          );
      } else {
        students = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email
          })
          .from(users)
          .where(
            and(
              eq(users.role, 'STUDENT'),
              eq(users.instituteId, quiz.instituteId),
              eq(users.isActive, true)
            )
          );
      }

      if (students.length === 0) return;

      const hoursLeft = notificationType === 'reminder_24h' ? 24 : 1;

      // Send reminder emails
      for (const student of students) {
        try {
          const emailSent = await emailService.sendEmail({
            to: student.email,
            from: '"Question Paper Generator" <noreply@qpg.com>',
            subject: `⏰ Reminder: ${quiz.title} - ${hoursLeft} Hour${hoursLeft > 1 ? 's' : ''} Left`,
            html: this.generateReminderEmail(student.name, quiz, hoursLeft),
            instituteId: quiz.instituteId
          });

          if (emailSent.success) {
            // Record the notification
            await db.insert(emailNotifications).values({
              paperId: quiz.id,
              studentId: student.id,
              notificationType,
              sentAt: new Date(),
              emailAddress: student.email
            });
          }
        } catch (error) {
          console.error(`Failed to send reminder to ${student.email}:`, error);
        }
      }

      console.log(`📧 Sent ${hoursLeft}-hour reminders for "${quiz.title}" to ${students.length} students`);
    } catch (error) {
      console.error('Error in sendReminderEmails:', error);
    }
  }

  private generateQuizLiveEmail(studentName: string, quiz: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
          .header { background: #4f46e5; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background: #f9fafb; }
          .button { background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 20px 0; }
          .footer { padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔔 Quiz Now Live!</h1>
          </div>
          <div class="content">
            <p>Hello ${studentName},</p>
            <p>The quiz <strong>"${quiz.title}"</strong> is now live and ready for you to take!</p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3>Quiz Details:</h3>
              <ul>
                <li><strong>Title:</strong> ${quiz.title}</li>
                <li><strong>Duration:</strong> ${quiz.duration} minutes</li>
                <li><strong>Available until:</strong> ${new Date(quiz.examDate || quiz.createdAt).toLocaleDateString()} at ${new Date(quiz.examDate || quiz.createdAt).toLocaleTimeString()}</li>
                <li><strong>Total Marks:</strong> ${quiz.totalMarks}</li>
              </ul>
            </div>

            <p>🚀 <strong>Ready to start?</strong> Log in to your student portal to begin the quiz.</p>
            
            <p style="color: #dc2626;"><strong>Important:</strong> Make sure you have a stable internet connection and complete the quiz before the deadline.</p>
          </div>
          <div class="footer">
            <p>Good luck with your quiz!</p>
            <p>Question Paper Generator System</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private generateReminderEmail(studentName: string, quiz: any, hoursLeft: number): string {
    const urgency = hoursLeft === 1 ? 'urgent' : 'reminder';
    const urgencyColor = hoursLeft === 1 ? '#dc2626' : '#f59e0b';
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
          .header { background: ${urgencyColor}; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background: #f9fafb; }
          .urgency-box { background: ${urgencyColor}; color: white; padding: 15px; border-radius: 8px; margin: 20px 0; text-align: center; }
          .button { background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 20px 0; }
          .footer { padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⏰ Quiz Reminder</h1>
          </div>
          <div class="content">
            <p>Hello ${studentName},</p>
            <p>This is a ${urgency} reminder that you have a quiz deadline approaching!</p>
            
            <div class="urgency-box">
              <h2>${hoursLeft} Hour${hoursLeft > 1 ? 's' : ''} Remaining!</h2>
              <p>Quiz: <strong>"${quiz.title}"</strong></p>
            </div>

            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3>Quiz Details:</h3>
              <ul>
                <li><strong>Title:</strong> ${quiz.title}</li>
                <li><strong>Duration:</strong> ${quiz.duration} minutes</li>
                <li><strong>Deadline:</strong> ${new Date(quiz.examDate || quiz.createdAt).toLocaleDateString()} at ${new Date(quiz.examDate || quiz.createdAt).toLocaleTimeString()}</li>
                <li><strong>Total Marks:</strong> ${quiz.totalMarks}</li>
              </ul>
            </div>

            ${hoursLeft === 1 ? 
              '<p style="color: #dc2626;"><strong>⚠️ URGENT:</strong> Only 1 hour left! Don\'t miss this quiz.</p>' :
              '<p><strong>📝 Reminder:</strong> You still have time to prepare and take this quiz.</p>'
            }
            
            <p>🔗 <strong>Access the quiz:</strong> Log in to your student portal to begin.</p>
            
            <p style="color: #6b7280; font-size: 14px;">💡 <em>Tip: Make sure you have a stable internet connection before starting.</em></p>
          </div>
          <div class="footer">
            <p>Best of luck!</p>
            <p>Question Paper Generator System</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

export const schedulerService = new SchedulerService();