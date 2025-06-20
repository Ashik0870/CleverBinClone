import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import StudentDashboard from '../../../../client/src/pages/student/dashboard';
import { USER_ROLES, STUDENT_ATTEMPT_STATUS } from '../../../../shared/schema';

// Mock dependencies
jest.mock('../../../../client/src/hooks/use-auth');
jest.mock('../../../../client/src/lib/queryClient');

describe('StudentDashboard', () => {
  let queryClient: QueryClient;
  
  const mockUseAuth = require('../../../../client/src/hooks/use-auth').useAuth;
  const mockApiRequest = require('../../../../client/src/lib/queryClient').apiRequest;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    mockUseAuth.mockReturnValue({
      user: { id: 1, name: 'John Student', role: USER_ROLES.STUDENT, instituteId: 1 },
    });

    jest.clearAllMocks();
  });

  const renderWithProviders = (component: React.ReactElement) => {
    return render(
      <QueryClientProvider client={queryClient}>
        {component}
      </QueryClientProvider>
    );
  };

  test('should display welcome message with student name', () => {
    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve({ papers: [], attempts: [], analytics: {} }),
    });

    renderWithProviders(<StudentDashboard />);

    expect(screen.getByText('Welcome back, John Student!')).toBeInTheDocument();
  });

  test('should display available papers count', async () => {
    const mockData = {
      papers: [
        { id: 1, title: 'Math Test 1', status: 'APPROVED' },
        { id: 2, title: 'Physics Quiz', status: 'APPROVED' },
      ],
      attempts: [],
      analytics: {}
    };

    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve(mockData),
    });

    renderWithProviders(<StudentDashboard />);

    await waitFor(() => {
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('Available Quizzes')).toBeInTheDocument();
    });
  });

  test('should display recent attempts', async () => {
    const mockData = {
      papers: [],
      attempts: [
        {
          id: 1,
          paperId: 1,
          paperTitle: 'Math Test 1',
          status: STUDENT_ATTEMPT_STATUS.COMPLETED,
          score: 85,
          startTime: '2023-01-01T10:00:00Z'
        },
        {
          id: 2,
          paperId: 2,
          paperTitle: 'Physics Quiz',
          status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS,
          score: 0,
          startTime: '2023-01-02T14:00:00Z'
        }
      ],
      analytics: {}
    };

    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve(mockData),
    });

    renderWithProviders(<StudentDashboard />);

    await waitFor(() => {
      expect(screen.getByText('Math Test 1')).toBeInTheDocument();
      expect(screen.getByText('Physics Quiz')).toBeInTheDocument();
      expect(screen.getByText('85%')).toBeInTheDocument();
      expect(screen.getByText('In Progress')).toBeInTheDocument();
    });
  });

  test('should display performance analytics', async () => {
    const mockData = {
      papers: [],
      attempts: [],
      analytics: {
        totalAttempts: 10,
        completedAttempts: 8,
        averageScore: 78.5,
        subjectPerformance: [
          { subject: 'Mathematics', averageScore: 85, attempts: 4 },
          { subject: 'Physics', averageScore: 72, attempts: 4 }
        ]
      }
    };

    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve(mockData),
    });

    renderWithProviders(<StudentDashboard />);

    await waitFor(() => {
      expect(screen.getByText('10')).toBeInTheDocument();
      expect(screen.getByText('Total Attempts')).toBeInTheDocument();
      expect(screen.getByText('78.5%')).toBeInTheDocument();
      expect(screen.getByText('Average Score')).toBeInTheDocument();
    });
  });

  test('should show loading state initially', () => {
    mockApiRequest.mockReturnValue(new Promise(() => {})); // Never resolves

    renderWithProviders(<StudentDashboard />);

    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
  });

  test('should handle empty data gracefully', async () => {
    const mockData = {
      papers: [],
      attempts: [],
      analytics: {
        totalAttempts: 0,
        completedAttempts: 0,
        averageScore: 0
      }
    };

    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve(mockData),
    });

    renderWithProviders(<StudentDashboard />);

    await waitFor(() => {
      expect(screen.getByText('0')).toBeInTheDocument();
      expect(screen.getByText('No recent attempts')).toBeInTheDocument();
    });
  });

  test('should display quick action buttons', async () => {
    const mockData = {
      papers: [{ id: 1, title: 'Test', status: 'APPROVED' }],
      attempts: [],
      analytics: {}
    };

    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve(mockData),
    });

    renderWithProviders(<StudentDashboard />);

    await waitFor(() => {
      expect(screen.getByText('Browse Quizzes')).toBeInTheDocument();
      expect(screen.getByText('View Performance')).toBeInTheDocument();
    });
  });

  test('should handle API errors', async () => {
    mockApiRequest.mockRejectedValue(new Error('Network error'));

    renderWithProviders(<StudentDashboard />);

    await waitFor(() => {
      expect(screen.getByText('Error loading dashboard data')).toBeInTheDocument();
    });
  });
});