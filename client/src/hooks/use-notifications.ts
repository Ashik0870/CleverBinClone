import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest, queryClient } from '../lib/queryClient';

// Types for notification requests
interface WelcomeEmailRequest {
  userId: number;
  tempPassword?: string;
}

interface PaperPublishedRequest {
  paperId: number;
  studentIds?: number[];
}

interface ResultsAvailableRequest {
  attemptId: number;
}

interface QuizReminderRequest {
  paperId: number;
  hoursLeft: number;
  studentIds?: number[];
}

interface CustomEmailRequest {
  recipients: string[];
  subject: string;
  message: string;
  isHtml?: boolean;
}

export const useNotifications = () => {
  // Test email configuration
  const testEmailConnection = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('GET', '/api/notifications/test-email');
      return response.json();
    },
    onSuccess: () => {
      console.log('Email connection test successful');
    },
    onError: (error) => {
      console.error('Email connection test failed:', error);
    },
  });

  // Send welcome email
  const sendWelcomeEmail = useMutation({
    mutationFn: async (data: WelcomeEmailRequest) => {
      const response = await apiRequest('POST', '/api/notifications/welcome-email', data);
      return response.json();
    },
    onSuccess: () => {
      console.log('Welcome email sent successfully');
    },
    onError: (error) => {
      console.error('Failed to send welcome email:', error);
    },
  });

  // Send paper published notification
  const sendPaperPublishedNotification = useMutation({
    mutationFn: async (data: PaperPublishedRequest) => {
      const response = await apiRequest('POST', '/api/notifications/paper-published', data);
      return response.json();
    },
    onSuccess: () => {
      console.log('Paper published notification sent successfully');
    },
    onError: (error) => {
      console.error('Failed to send paper published notification:', error);
    },
  });

  // Send results available notification
  const sendResultsNotification = useMutation({
    mutationFn: async (data: ResultsAvailableRequest) => {
      const response = await apiRequest('POST', '/api/notifications/results-available', data);
      return response.json();
    },
    onSuccess: () => {
      console.log('Results notification sent successfully');
    },
    onError: (error) => {
      console.error('Failed to send results notification:', error);
    },
  });

  // Send quiz reminder
  const sendQuizReminder = useMutation({
    mutationFn: async (data: QuizReminderRequest) => {
      const response = await apiRequest('POST', '/api/notifications/quiz-reminder', data);
      return response.json();
    },
    onSuccess: () => {
      console.log('Quiz reminder sent successfully');
    },
    onError: (error) => {
      console.error('Failed to send quiz reminder:', error);
    },
  });

  // Send custom email
  const sendCustomEmail = useMutation({
    mutationFn: async (data: CustomEmailRequest) => {
      const response = await apiRequest('POST', '/api/notifications/custom-email', data);
      return response.json();
    },
    onSuccess: () => {
      console.log('Custom email sent successfully');
    },
    onError: (error) => {
      console.error('Failed to send custom email:', error);
    },
  });

  // Get notification history
  const {
    data: notificationHistory,
    isLoading: isLoadingHistory,
    error: historyError,
  } = useQuery({
    queryKey: ['/api/notifications/history'],
    enabled: false, // Only fetch when explicitly requested
  });

  return {
    testEmailConnection,
    sendWelcomeEmail,
    sendPaperPublishedNotification,
    sendResultsNotification,
    sendQuizReminder,
    sendCustomEmail,
    notificationHistory,
    isLoadingHistory,
    historyError,
  };
};

export default useNotifications;