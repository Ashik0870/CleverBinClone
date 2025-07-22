import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface EmailTestResult {
  success: boolean;
  message: string;
}

interface CustomEmailData {
  recipients: string[];
  subject: string;
  message: string;
  isHtml: boolean;
}

interface PaperNotificationData {
  paperId: string;
  studentIds?: number[];
}

interface QuizReminderData {
  paperId: string;
  hoursLeft: number;
  studentIds?: number[];
}

export function useNotifications() {
  const testEmailConnection = useMutation({
    mutationFn: async (): Promise<EmailTestResult> => {
      const response = await apiRequest('POST', '/api/notifications/test');
      return await response.json();
    },
  });

  const sendCustomEmail = useMutation({
    mutationFn: async (data: CustomEmailData): Promise<EmailTestResult> => {
      const response = await apiRequest('POST', '/api/notifications/custom', data);
      return await response.json();
    },
  });

  const sendPaperPublishedNotification = useMutation({
    mutationFn: async (data: PaperNotificationData): Promise<EmailTestResult> => {
      const response = await apiRequest('POST', '/api/notifications/paper-published', data);
      return await response.json();
    },
  });

  const sendQuizReminder = useMutation({
    mutationFn: async (data: QuizReminderData): Promise<EmailTestResult> => {
      const response = await apiRequest('POST', '/api/notifications/quiz-reminder', data);
      return await response.json();
    },
  });

  return {
    testEmailConnection,
    sendCustomEmail,
    sendPaperPublishedNotification,
    sendQuizReminder,
  };
}