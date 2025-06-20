import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import Sidebar from '../../../../client/src/components/layout/sidebar';
import { USER_ROLES } from '../../../../shared/schema';

// Mock wouter
jest.mock('wouter', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href} data-testid={`link-${href}`}>{children}</a>
  ),
  useLocation: () => ['/dashboard', jest.fn()],
}));

// Mock useAuth hook
const mockUseAuth = jest.fn();
jest.mock('../../../../client/src/hooks/use-auth', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('Sidebar Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should render navigation items for faculty user', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.FACULTY, name: 'John Doe' },
    });

    render(<Sidebar />);

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Question Bank')).toBeInTheDocument();
    expect(screen.getByText('Paper Generator')).toBeInTheDocument();
    expect(screen.getByText('Templates')).toBeInTheDocument();
    expect(screen.getByText('Analytics')).toBeInTheDocument();
  });

  test('should render admin navigation items for institute admin', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, name: 'Admin User' },
    });

    render(<Sidebar />);

    expect(screen.getByText('User Management')).toBeInTheDocument();
    expect(screen.getByText('Faculty Assignments')).toBeInTheDocument();
    expect(screen.getByText('System Settings')).toBeInTheDocument();
  });

  test('should render super admin specific items', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.SUPER_ADMIN, name: 'Super Admin' },
    });

    render(<Sidebar />);

    expect(screen.getByText('Institute Management')).toBeInTheDocument();
    expect(screen.getByText('User Management')).toBeInTheDocument();
    expect(screen.getByText('Faculty Assignments')).toBeInTheDocument();
  });

  test('should render student navigation items', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.STUDENT, name: 'Student User' },
    });

    render(<Sidebar />);

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Available Quizzes')).toBeInTheDocument();
    expect(screen.getByText('My Performance')).toBeInTheDocument();
  });

  test('should not render admin items for student', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.STUDENT, name: 'Student User' },
    });

    render(<Sidebar />);

    expect(screen.queryByText('User Management')).not.toBeInTheDocument();
    expect(screen.queryByText('Institute Management')).not.toBeInTheDocument();
    expect(screen.queryByText('Question Bank')).not.toBeInTheDocument();
  });

  test('should display user name and role', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1, role: USER_ROLES.FACULTY, name: 'John Doe' },
    });

    render(<Sidebar />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  test('should handle missing user gracefully', () => {
    mockUseAuth.mockReturnValue({
      user: null,
    });

    render(<Sidebar />);

    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
  });
});