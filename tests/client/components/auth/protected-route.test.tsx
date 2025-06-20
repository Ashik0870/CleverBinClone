import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProtectedRoute, AdminRoute, FacultyRoute, StudentRoute } from '../../../../client/src/components/auth/protected-route';
import { AuthProvider } from '../../../../client/src/hooks/use-auth';
import { USER_ROLES } from '../../../../shared/schema';

// Mock wouter
jest.mock('wouter', () => ({
  Redirect: ({ to }: { to: string }) => <div data-testid="redirect">{to}</div>,
  Route: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// Mock useAuth hook
const mockUseAuth = jest.fn();
jest.mock('../../../../client/src/hooks/use-auth', () => ({
  useAuth: () => mockUseAuth(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe('Protected Route Components', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    jest.clearAllMocks();
  });

  const TestComponent = () => <div data-testid="test-component">Protected Content</div>;

  const renderWithProviders = (component: React.ReactElement) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{component}</AuthProvider>
      </QueryClientProvider>
    );
  };

  describe('ProtectedRoute', () => {
    test('should show loading state when auth is loading', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isLoading: true,
      });

      renderWithProviders(
        <ProtectedRoute path="/test" component={TestComponent} />
      );

      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
    });

    test('should redirect to auth when user is not authenticated', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isLoading: false,
      });

      renderWithProviders(
        <ProtectedRoute path="/test" component={TestComponent} />
      );

      expect(screen.getByTestId('redirect')).toHaveTextContent('/auth');
    });

    test('should render component when user is authenticated', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.FACULTY },
        isLoading: false,
      });

      renderWithProviders(
        <ProtectedRoute path="/test" component={TestComponent} />
      );

      expect(screen.getByTestId('test-component')).toBeInTheDocument();
    });
  });

  describe('AdminRoute', () => {
    test('should render component for super admin', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.SUPER_ADMIN },
        isLoading: false,
      });

      renderWithProviders(
        <AdminRoute path="/admin" component={TestComponent} />
      );

      expect(screen.getByTestId('test-component')).toBeInTheDocument();
    });

    test('should render component for institute admin', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN },
        isLoading: false,
      });

      renderWithProviders(
        <AdminRoute path="/admin" component={TestComponent} />
      );

      expect(screen.getByTestId('test-component')).toBeInTheDocument();
    });

    test('should show access denied for faculty', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.FACULTY },
        isLoading: false,
      });

      renderWithProviders(
        <AdminRoute path="/admin" component={TestComponent} />
      );

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.getByText('You do not have permission to access this page.')).toBeInTheDocument();
    });

    test('should show access denied for student', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.STUDENT },
        isLoading: false,
      });

      renderWithProviders(
        <AdminRoute path="/admin" component={TestComponent} />
      );

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
    });

    test('should redirect to auth when not authenticated', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isLoading: false,
      });

      renderWithProviders(
        <AdminRoute path="/admin" component={TestComponent} />
      );

      expect(screen.getByTestId('redirect')).toHaveTextContent('/auth');
    });
  });

  describe('FacultyRoute', () => {
    test('should render component for faculty', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.FACULTY },
        isLoading: false,
      });

      renderWithProviders(
        <FacultyRoute path="/faculty" component={TestComponent} />
      );

      expect(screen.getByTestId('test-component')).toBeInTheDocument();
    });

    test('should render component for institute admin', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN },
        isLoading: false,
      });

      renderWithProviders(
        <FacultyRoute path="/faculty" component={TestComponent} />
      );

      expect(screen.getByTestId('test-component')).toBeInTheDocument();
    });

    test('should render component for super admin', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.SUPER_ADMIN },
        isLoading: false,
      });

      renderWithProviders(
        <FacultyRoute path="/faculty" component={TestComponent} />
      );

      expect(screen.getByTestId('test-component')).toBeInTheDocument();
    });

    test('should show access denied for student', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.STUDENT },
        isLoading: false,
      });

      renderWithProviders(
        <FacultyRoute path="/faculty" component={TestComponent} />
      );

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
    });

    test('should show access denied for reviewer', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.REVIEWER },
        isLoading: false,
      });

      renderWithProviders(
        <FacultyRoute path="/faculty" component={TestComponent} />
      );

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
    });
  });

  describe('StudentRoute', () => {
    test('should render component for student', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.STUDENT },
        isLoading: false,
      });

      renderWithProviders(
        <StudentRoute path="/student" component={TestComponent} />
      );

      expect(screen.getByTestId('test-component')).toBeInTheDocument();
    });

    test('should show access denied for faculty', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.FACULTY },
        isLoading: false,
      });

      renderWithProviders(
        <StudentRoute path="/student" component={TestComponent} />
      );

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
    });

    test('should show access denied for admin', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN },
        isLoading: false,
      });

      renderWithProviders(
        <StudentRoute path="/student" component={TestComponent} />
      );

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
    });

    test('should redirect to auth when not authenticated', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isLoading: false,
      });

      renderWithProviders(
        <StudentRoute path="/student" component={TestComponent} />
      );

      expect(screen.getByTestId('redirect')).toHaveTextContent('/auth');
    });
  });

  describe('Error Handling', () => {
    test('should handle auth hook errors gracefully', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isLoading: false,
        error: new Error('Auth error'),
      });

      renderWithProviders(
        <ProtectedRoute path="/test" component={TestComponent} />
      );

      expect(screen.getByTestId('redirect')).toHaveTextContent('/auth');
    });

    test('should handle missing user role', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 1 }, // Missing role
        isLoading: false,
      });

      renderWithProviders(
        <AdminRoute path="/admin" component={TestComponent} />
      );

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
    });
  });
});