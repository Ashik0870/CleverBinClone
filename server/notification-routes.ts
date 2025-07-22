import { Router, Request, Response } from 'express';
import { requireAuth, requireRole } from './auth';
import { USER_ROLES } from '@shared/schema';
import { emailService } from './email-service';
import { paperStatusService } from './paper-status-service';
import { db } from './db';
import { users, institutes, questionPapers, studentAttempts } from '@shared/schema';
import { eq, and, inArray } from 'drizzle-orm';

const router = Router();

// Test email connection (simple test)
router.post('/notifications/test', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    const instituteId = user?.role === USER_ROLES.SUPER_ADMIN ? undefined : user?.instituteId;
    const result = await emailService.testConnection(instituteId);
    res.json(result);
  } catch (error) {
    console.error('Email test error:', error);
    res.status(500).json({
      success: false,
      message: 'Error testing email service',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Test email configuration
router.get('/notifications/test-email', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    const instituteId = user?.role === USER_ROLES.SUPER_ADMIN ? undefined : user?.instituteId;
    const result = await emailService.testConnection(instituteId);
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Email service is configured and working properly'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Email service connection failed. Check SMTP configuration.'
      });
    }
  } catch (error) {
    console.error('Email test error:', error);
    res.status(500).json({
      success: false,
      message: 'Error testing email service',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Send welcome email to new user
router.post('/notifications/welcome-email', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req: Request, res: Response) => {
  try {
    const { userId, tempPassword } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    // Get user details
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId));
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get institute details
    const [institute] = await db
      .select()
      .from(institutes)
      .where(eq(institutes.id, user.instituteId!));
    
    if (!institute) {
      return res.status(404).json({
        success: false,
        message: 'Institute not found'
      });
    }

    const emailSent = await emailService.sendWelcomeEmail(user, institute, tempPassword, institute.id);
    
    if (emailSent) {
      res.json({
        success: true,
        message: 'Welcome email sent successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send welcome email'
      });
    }
  } catch (error) {
    console.error('Welcome email error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending welcome email'
    });
  }
});

// Send paper published notification to students
router.post('/notifications/paper-published', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req: Request, res: Response) => {
  try {
    const { paperId, studentIds } = req.body;
    
    if (!paperId) {
      return res.status(400).json({
        success: false,
        message: 'Paper ID is required'
      });
    }

    // Get paper details
    const [paper] = await db
      .select()
      .from(questionPapers)
      .where(eq(questionPapers.id, paperId));
    
    if (!paper) {
      return res.status(404).json({
        success: false,
        message: 'Paper not found'
      });
    }

    // Get institute details
    const [institute] = await db
      .select()
      .from(institutes)
      .where(eq(institutes.id, paper.instituteId));
    
    if (!institute) {
      return res.status(404).json({
        success: false,
        message: 'Institute not found'
      });
    }

    // Get student details
    let studentsQuery = db
      .select({
        id: users.id,
        name: users.name,
        email: users.email
      })
      .from(users)
      .where(
        and(
          eq(users.role, USER_ROLES.STUDENT),
          eq(users.instituteId, paper.instituteId),
          eq(users.isActive, true)
        )
      );

    // If specific student IDs provided, filter by them
    if (studentIds && studentIds.length > 0) {
      studentsQuery = studentsQuery.where(inArray(users.id, studentIds));
    }

    const students = await studentsQuery;
    
    if (students.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No active students found'
      });
    }

    const studentEmails = students.map(s => s.email);
    const studentNames = students.map(s => s.name);

    const emailSent = await emailService.sendPaperPublishedEmail(studentEmails, paper, institute, studentNames, institute.id);
    
    if (emailSent) {
      res.json({
        success: true,
        message: `Paper published notification sent to ${students.length} students`
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send paper published notifications'
      });
    }
  } catch (error) {
    console.error('Paper published email error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending paper published notifications'
    });
  }
});

// Send results available notification
router.post('/notifications/results-available', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req: Request, res: Response) => {
  try {
    const { attemptId } = req.body;
    
    if (!attemptId) {
      return res.status(400).json({
        success: false,
        message: 'Attempt ID is required'
      });
    }

    // Get attempt details with student and paper info
    const [attempt] = await db
      .select({
        id: studentAttempts.id,
        score: studentAttempts.score,
        maxScore: studentAttempts.maxScore,
        studentId: studentAttempts.studentId,
        paperId: studentAttempts.paperId,
        instituteId: studentAttempts.instituteId
      })
      .from(studentAttempts)
      .where(eq(studentAttempts.id, attemptId));
    
    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Attempt not found'
      });
    }

    // Get student details
    const [student] = await db
      .select()
      .from(users)
      .where(eq(users.id, attempt.studentId));
    
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Get paper details
    const [paper] = await db
      .select()
      .from(questionPapers)
      .where(eq(questionPapers.id, attempt.paperId));
    
    if (!paper) {
      return res.status(404).json({
        success: false,
        message: 'Paper not found'
      });
    }

    // Get institute details
    const [institute] = await db
      .select()
      .from(institutes)
      .where(eq(institutes.id, attempt.instituteId));
    
    if (!institute) {
      return res.status(404).json({
        success: false,
        message: 'Institute not found'
      });
    }

    const emailSent = await emailService.sendResultsAvailableEmail(
      student.email,
      paper,
      attempt.score,
      attempt.maxScore,
      student.name,
      institute,
      institute.id
    );
    
    if (emailSent) {
      res.json({
        success: true,
        message: 'Results notification sent successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send results notification'
      });
    }
  } catch (error) {
    console.error('Results email error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending results notification'
    });
  }
});

// Send quiz reminder
router.post('/notifications/quiz-reminder', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req: Request, res: Response) => {
  try {
    const { paperId, hoursLeft, studentIds } = req.body;
    
    if (!paperId || !hoursLeft) {
      return res.status(400).json({
        success: false,
        message: 'Paper ID and hours left are required'
      });
    }

    // Get paper details
    const [paper] = await db
      .select()
      .from(questionPapers)
      .where(eq(questionPapers.id, paperId));
    
    if (!paper) {
      return res.status(404).json({
        success: false,
        message: 'Paper not found'
      });
    }

    // Get institute details
    const [institute] = await db
      .select()
      .from(institutes)
      .where(eq(institutes.id, paper.instituteId));
    
    if (!institute) {
      return res.status(404).json({
        success: false,
        message: 'Institute not found'
      });
    }

    // Get students who haven't completed the quiz yet
    let studentsQuery = db
      .select({
        id: users.id,
        name: users.name,
        email: users.email
      })
      .from(users)
      .where(
        and(
          eq(users.role, USER_ROLES.STUDENT),
          eq(users.instituteId, paper.instituteId),
          eq(users.isActive, true)
        )
      );

    // If specific student IDs provided, filter by them
    if (studentIds && studentIds.length > 0) {
      studentsQuery = studentsQuery.where(inArray(users.id, studentIds));
    }

    const students = await studentsQuery;
    
    if (students.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No students found for reminder'
      });
    }

    const studentEmails = students.map(s => s.email);
    const studentNames = students.map(s => s.name);

    const emailSent = await emailService.sendQuizReminder(studentEmails, paper, institute, studentNames, hoursLeft, institute.id);
    
    if (emailSent) {
      res.json({
        success: true,
        message: `Quiz reminder sent to ${students.length} students`
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send quiz reminders'
      });
    }
  } catch (error) {
    console.error('Quiz reminder error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending quiz reminders'
    });
  }
});

// Send custom email to users
router.post('/notifications/custom-email', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req: Request, res: Response) => {
  try {
    const { recipients, subject, message, isHtml = false } = req.body;
    const user = req.user as any;
    
    if (!recipients || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Recipients, subject, and message are required'
      });
    }

    if (!Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Recipients must be a non-empty array'
      });
    }

    // Get institute details
    const [institute] = await db
      .select()
      .from(institutes)
      .where(eq(institutes.id, user.instituteId));
    
    if (!institute) {
      return res.status(404).json({
        success: false,
        message: 'Institute not found'
      });
    }

    const emailSent = await emailService.sendCustomEmail(recipients, subject, message, institute, isHtml, institute.id);
    
    if (emailSent) {
      res.json({
        success: true,
        message: `Custom email sent to ${recipients.length} recipients`
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send custom email'
      });
    }
  } catch (error) {
    console.error('Custom email error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending custom email'
    });
  }
});

// Trigger quiz live notification when paper is published
router.post('/notifications/quiz-live', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY]), async (req: Request, res: Response) => {
  try {
    const { paperId } = req.body;
    
    if (!paperId) {
      return res.status(400).json({
        success: false,
        message: 'Paper ID is required'
      });
    }

    // Trigger immediate quiz live notification
    await paperStatusService.onPaperPublished(paperId);
    
    res.json({
      success: true,
      message: 'Quiz live notifications triggered successfully'
    });
  } catch (error) {
    console.error('Quiz live notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Error triggering quiz live notifications'
    });
  }
});

// Get email notification history (for future implementation)
router.get('/notifications/history', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req: Request, res: Response) => {
  try {
    // This would typically fetch from a notifications log table
    // For now, return a placeholder response
    res.json({
      success: true,
      message: 'Email notification history endpoint (to be implemented)',
      notifications: []
    });
  } catch (error) {
    console.error('Notification history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching notification history'
    });
  }
});

// Send custom email
router.post('/notifications/custom', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req: Request, res: Response) => {
  try {
    const { recipients, subject, message, isHtml } = req.body;
    
    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Recipients array is required'
      });
    }

    if (!subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Subject and message are required'
      });
    }

    // Send emails individually to ensure delivery
    let successCount = 0;
    let failureCount = 0;

    for (const email of recipients) {
      try {
        const result = await emailService.sendEmail({
          to: email,
          from: `"Question Paper Generator" <noreply@qpg.com>`,
          subject: subject,
          text: isHtml ? undefined : message,
          html: isHtml ? message : undefined,
        });

        if (result.success) {
          successCount++;
        } else {
          failureCount++;
        }
      } catch (error) {
        console.error(`Failed to send email to ${email}:`, error);
        failureCount++;
      }
    }

    res.json({
      success: successCount > 0,
      message: `Sent ${successCount} emails successfully${failureCount > 0 ? `, ${failureCount} failed` : ''}`,
      details: {
        sent: successCount,
        failed: failureCount,
        total: recipients.length
      }
    });
  } catch (error) {
    console.error('Custom email error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending custom emails'
    });
  }
});

export { router as notificationRouter };