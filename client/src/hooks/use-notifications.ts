import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface TestEmailConnectionResponse {
  success: boolean;
  message: string;
}

interface SendCustomEmailRequest {
  recipients: string[];
  subject: string;
  message: string;
  isHtml?: boolean;
}

interface SendPaperNotificationRequest {
  paperId: string;
  studentIds?: number[];
}

interface SendQuizReminderRequest {
  paperId: string;
  hoursLeft: number;
  studentIds?: number[];
}

export function useNotifications() {
  const testEmailConnection = useMutation<TestEmailConnectionResponse, Error>({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/notifications/test');
      return await response.json();
    }
  });

  const sendCustomEmail = useMutation<any, Error, SendCustomEmailRequest>({
    mutationFn: async (emailData) => {
      const response = await apiRequest('POST', '/api/notifications/custom', emailData);
      return await response.json();
    }
  });

  const sendPaperPublishedNotification = useMutation<any, Error, SendPaperNotificationRequest>({
    mutationFn: async (notificationData) => {
      const response = await apiRequest('POST', '/api/notifications/paper-published', notificationData);
      return await response.json();
    }
  });

  const sendQuizReminder = useMutation<any, Error, SendQuizReminderRequest>({
    mutationFn: async (reminderData) => {
      const response = await apiRequest('POST', '/api/notifications/quiz-reminder', reminderData);
      return await response.json();
    }
  });

  return {
    testEmailConnection,
    sendCustomEmail,
    sendPaperPublishedNotification,
    sendQuizReminder,
  };
}

export { useNotifications as default };