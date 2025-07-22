import { db } from './db';
import { questionPapers, users, institutes } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import { emailService } from './email-service';
import { schedulerService } from './scheduler-service';

// Service to handle paper status changes and trigger notifications
export class PaperStatusService {
  
  // When a paper is published/approved, immediately send notifications
  static async onPaperPublished(paperId: number) {
    try {
      console.log(`📄 Paper ${paperId} published - sending immediate notifications`);
      
      // Get paper details
      const [paper] = await db
        .select()
        .from(questionPapers)
        .where(eq(questionPapers.id, paperId));
      
      if (!paper) {
        console.error(`Paper ${paperId} not found`);
        return;
      }

      // Get institute details
      const [institute] = await db
        .select()
        .from(institutes)
        .where(eq(institutes.id, paper.instituteId));
      
      if (!institute) {
        console.error(`Institute ${paper.instituteId} not found`);
        return;
      }

      // Get all active students in the institute
      const students = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email
        })
        .from(users)
        .where(
          and(
            eq(users.role, 'STUDENT'),
            eq(users.instituteId, paper.instituteId),
            eq(users.isActive, true)
          )
        );

      if (students.length === 0) {
        console.log(`No active students found for institute ${paper.instituteId}`);
        return;
      }

      // Send immediate notification emails
      for (const student of students) {
        try {
          const emailSent = await emailService.sendEmail({
            to: student.email,
            from: '"Question Paper Generator" <noreply@qpg.com>',
            subject: `🔔 New Quiz Available: ${paper.title}`,
            html: this.generateQuizAvailableEmail(student.name, paper, institute),
            instituteId: paper.instituteId
          });

          if (emailSent.success) {
            console.log(`✅ Notification sent to ${student.email} for paper ${paper.title}`);
          } else {
            console.error(`❌ Failed to send notification to ${student.email}`);
          }
        } catch (error) {
          console.error(`Error sending notification to ${student.email}:`, error);
        }
      }

      console.log(`📧 Sent quiz available notifications for "${paper.title}" to ${students.length} students`);
    } catch (error) {
      console.error('Error in onPaperPublished:', error);
    }
  }

  private static generateQuizAvailableEmail(studentName: string, paper: any, institute: any): string {
    const examDate = paper.examDate ? new Date(paper.examDate) : new Date();
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
          .header { background: #4f46e5; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background: #f9fafb; }
          .quiz-card { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10b981; }
          .button { background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 20px 0; }
          .footer { padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
          .urgent { background: #fef3c7; padding: 15px; border-radius: 8px; border-left: 4px solid #f59e0b; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔔 New Quiz Available!</h1>
            <p style="margin: 0; opacity: 0.9;">${institute.name}</p>
          </div>
          <div class="content">
            <p>Hello <strong>${studentName}</strong>,</p>
            <p>A new quiz has been published and is now available for you to take!</p>
            
            <div class="quiz-card">
              <h3 style="margin-top: 0; color: #1f2937;">📝 ${paper.title}</h3>
              <div style="color: #6b7280; margin: 10px 0;">
                ${paper.description ? `<p><strong>Description:</strong> ${paper.description}</p>` : ''}
                <p><strong>Duration:</strong> ${paper.duration} minutes</p>
                <p><strong>Total Marks:</strong> ${paper.totalMarks}</p>
                <p><strong>Exam Date:</strong> ${examDate.toLocaleDateString()} at ${examDate.toLocaleTimeString()}</p>
              </div>
            </div>

            <div class="urgent">
              <p style="margin: 0;"><strong>⚡ Action Required:</strong> Log in to your student portal to access and complete this quiz.</p>
            </div>
            
            <p><strong>📋 Instructions:</strong></p>
            <ul style="color: #6b7280;">
              <li>Make sure you have a stable internet connection</li>
              <li>Complete the quiz within the allocated time</li>
              <li>Review your answers before submitting</li>
              <li>Contact your instructor if you face any technical issues</li>
            </ul>
            
            ${paper.instructions ? `
            <div style="background: #e0f2fe; padding: 15px; border-radius: 8px; margin: 15px 0;">
              <strong>📝 Special Instructions:</strong>
              <p style="margin: 5px 0 0 0;">${paper.instructions}</p>
            </div>
            ` : ''}
          </div>
          <div class="footer">
            <p>Good luck with your quiz!</p>
            <p><strong>${institute.name}</strong><br>Question Paper Generator System</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

export const paperStatusService = PaperStatusService;