import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import FacultyAssignmentsPage from '../../../../client/src/pages/administration/faculty-assignments';
import { USER_ROLES } from '../../../../shared/schema';

// Mock dependencies
jest.mock('../../../../client/src/hooks/use-auth');
jest.mock('../../../../client/src/hooks/use-toast');
jest.mock('../../../../client/src/lib/queryClient');

describe('FacultyAssignmentsPage', () => {
  let queryClient: QueryClient;
  
  const mockUseAuth = require('../../../../client/src/hooks/use-auth').useAuth;
  const mockUseToast = require('../../../../client/src/hooks/use-toast').useToast;
  const mockApiRequest = require('../../../../client/src/lib/queryClient').apiRequest;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    mockUseToast.mockReturnValue({
      toast: jest.fn(),
    });

    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve({}),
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

  test('should render institute selector for super admin', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.SUPER_ADMIN },
    });

    renderWithProviders(<FacultyAssignmentsPage />);

    expect(screen.getByText('Select Institute')).toBeInTheDocument();
    expect(screen.getByText('Choose an institute to manage faculty subject assignments')).toBeInTheDocument();
  });

  test('should not show institute selector for institute admin', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 },
    });

    renderWithProviders(<FacultyAssignmentsPage />);

    expect(screen.queryByText('Select Institute')).not.toBeInTheDocument();
  });

  test('should show no institute selected warning for super admin', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.SUPER_ADMIN },
    });

    renderWithProviders(<FacultyAssignmentsPage />);

    expect(screen.getByText('No Institute Selected')).toBeInTheDocument();
    expect(screen.getByText('Please select an institute to view and manage faculty subject assignments.')).toBeInTheDocument();
  });

  test('should display faculty members list', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 },
    });

    const mockFacultyData = {
      users: [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: USER_ROLES.FACULTY },
        { id: 2, name: 'Jane Smith', email: 'jane@example.com', role: USER_ROLES.FACULTY },
      ]
    };

    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve(mockFacultyData),
    });

    renderWithProviders(<FacultyAssignmentsPage />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    });
  });

  test('should show no faculty found message when no faculty exist', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 },
    });

    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve({ users: [] }),
    });

    renderWithProviders(<FacultyAssignmentsPage />);

    await waitFor(() => {
      expect(screen.getByText('No Faculty Found')).toBeInTheDocument();
      expect(screen.getByText('No faculty members found for this institute.')).toBeInTheDocument();
    });
  });

  test('should select faculty and show their assignments', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 },
    });

    const mockFacultyData = {
      users: [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: USER_ROLES.FACULTY },
      ]
    };

    const mockAssignments = [
      {
        id: 1,
        userId: 1,
        subjectId: 1,
        subjectName: 'Mathematics',
        subjectCode: 'MATH101',
        createdAt: '2023-01-01T00:00:00Z'
      }
    ];

    mockApiRequest
      .mockResolvedValueOnce({ json: () => Promise.resolve(mockFacultyData) })
      .mockResolvedValueOnce({ json: () => Promise.resolve(mockAssignments) });

    renderWithProviders(<FacultyAssignmentsPage />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('John Doe'));

    await waitFor(() => {
      expect(screen.getByText('Mathematics')).toBeInTheDocument();
      expect(screen.getByText('MATH101')).toBeInTheDocument();
    });
  });

  test('should show assign subject button when faculty is selected', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 },
    });

    const mockFacultyData = {
      users: [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: USER_ROLES.FACULTY },
      ]
    };

    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve(mockFacultyData),
    });

    renderWithProviders(<FacultyAssignmentsPage />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('John Doe'));

    await waitFor(() => {
      expect(screen.getByText('Assign Subject')).toBeInTheDocument();
    });
  });

  test('should open assign subject dialog', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 },
    });

    const mockFacultyData = {
      users: [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: USER_ROLES.FACULTY },
      ]
    };

    const mockAvailableSubjects = [
      { id: 1, name: 'Mathematics', code: 'MATH101' },
      { id: 2, name: 'Physics', code: 'PHY101' },
    ];

    mockApiRequest
      .mockResolvedValueOnce({ json: () => Promise.resolve(mockFacultyData) })
      .mockResolvedValueOnce({ json: () => Promise.resolve([]) })
      .mockResolvedValueOnce({ json: () => Promise.resolve(mockAvailableSubjects) });

    renderWithProviders(<FacultyAssignmentsPage />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('John Doe'));

    await waitFor(() => {
      expect(screen.getByText('Assign Subject')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Assign Subject'));

    await waitFor(() => {
      expect(screen.getByText('Assign Subject to Faculty')).toBeInTheDocument();
      expect(screen.getByText('Select a subject to assign to this faculty member')).toBeInTheDocument();
    });
  });

  test('should handle successful subject assignment', async () => {
    const mockToast = jest.fn();
    mockUseToast.mockReturnValue({ toast: mockToast });

    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 },
    });

    const mockFacultyData = {
      users: [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: USER_ROLES.FACULTY },
      ]
    };

    const mockAvailableSubjects = [
      { id: 1, name: 'Mathematics', code: 'MATH101' },
    ];

    const mockNewAssignment = {
      id: 1,
      userId: 1,
      subjectId: 1,
      instituteId: 1,
      createdBy: 1
    };

    mockApiRequest
      .mockResolvedValueOnce({ json: () => Promise.resolve(mockFacultyData) })
      .mockResolvedValueOnce({ json: () => Promise.resolve([]) })
      .mockResolvedValueOnce({ json: () => Promise.resolve(mockAvailableSubjects) })
      .mockResolvedValueOnce({ json: () => Promise.resolve(mockNewAssignment) });

    renderWithProviders(<FacultyAssignmentsPage />);

    await waitFor(() => {
      fireEvent.click(screen.getByText('John Doe'));
    });

    await waitFor(() => {
      fireEvent.click(screen.getByText('Assign Subject'));
    });

    await waitFor(() => {
      expect(screen.getByDisplayValue('Mathematics (MATH101)')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Assign Subject'));

    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith({
        title: 'Subject assigned successfully',
        description: 'The faculty member now has access to this subject',
      });
    });
  });

  test('should handle assignment errors', async () => {
    const mockToast = jest.fn();
    mockUseToast.mockReturnValue({ toast: mockToast });

    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 },
    });

    const mockFacultyData = {
      users: [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: USER_ROLES.FACULTY },
      ]
    };

    mockApiRequest
      .mockResolvedValueOnce({ json: () => Promise.resolve(mockFacultyData) })
      .mockResolvedValueOnce({ json: () => Promise.resolve([]) })
      .mockResolvedValueOnce({ json: () => Promise.resolve([]) })
      .mockRejectedValueOnce(new Error('Assignment failed'));

    renderWithProviders(<FacultyAssignmentsPage />);

    await waitFor(() => {
      fireEvent.click(screen.getByText('John Doe'));
    });

    await waitFor(() => {
      fireEvent.click(screen.getByText('Assign Subject'));
    });

    fireEvent.click(screen.getByText('Assign Subject'));

    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith({
        title: 'Failed to assign subject',
        description: 'Assignment failed',
        variant: 'destructive',
      });
    });
  });

  test('should remove subject assignment', async () => {
    const mockToast = jest.fn();
    mockUseToast.mockReturnValue({ toast: mockToast });

    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 },
    });

    const mockFacultyData = {
      users: [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: USER_ROLES.FACULTY },
      ]
    };

    const mockAssignments = [
      {
        id: 1,
        userId: 1,
        subjectId: 1,
        subjectName: 'Mathematics',
        subjectCode: 'MATH101',
        createdAt: '2023-01-01T00:00:00Z'
      }
    ];

    mockApiRequest
      .mockResolvedValueOnce({ json: () => Promise.resolve(mockFacultyData) })
      .mockResolvedValueOnce({ json: () => Promise.resolve(mockAssignments) })
      .mockResolvedValueOnce({ json: () => Promise.resolve({ message: 'Assignment removed successfully' }) });

    renderWithProviders(<FacultyAssignmentsPage />);

    await waitFor(() => {
      fireEvent.click(screen.getByText('John Doe'));
    });

    await waitFor(() => {
      expect(screen.getByText('Mathematics')).toBeInTheDocument();
    });

    const deleteButton = screen.getByRole('button', { name: /delete/i });
    fireEvent.click(deleteButton);

    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith({
        title: 'Assignment removed',
        description: 'Subject assignment has been removed from this faculty member',
      });
    });
  });

  test('should show no assignments message when faculty has no assignments', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 },
    });

    const mockFacultyData = {
      users: [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: USER_ROLES.FACULTY },
      ]
    };

    mockApiRequest
      .mockResolvedValueOnce({ json: () => Promise.resolve(mockFacultyData) })
      .mockResolvedValueOnce({ json: () => Promise.resolve([]) });

    renderWithProviders(<FacultyAssignmentsPage />);

    await waitFor(() => {
      fireEvent.click(screen.getByText('John Doe'));
    });

    await waitFor(() => {
      expect(screen.getByText('No Assignments Found')).toBeInTheDocument();
      expect(screen.getByText('This faculty member has no subject assignments yet. Click "Assign Subject" to add one.')).toBeInTheDocument();
    });
  });

  test('should show loading states', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 },
    });

    // Mock loading state
    mockApiRequest.mockReturnValue(new Promise(() => {}));

    renderWithProviders(<FacultyAssignmentsPage />);

    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
  });
});