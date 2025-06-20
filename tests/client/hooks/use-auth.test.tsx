import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '../../../client/src/hooks/use-auth';
import { USER_ROLES } from '../../../shared/schema';

// Mock the API request function
jest.mock('../../../client/src/lib/queryClient', () => ({
  apiRequest: jest.fn(),
  queryClient: {
    setQueryData: jest.fn(),
    invalidateQueries: jest.fn(),
  },
}));

// Mock toast hook
jest.mock('../../../client/src/hooks/use-toast', () => ({
  useToast: () => ({
    toast: jest.fn(),
  }),
}));

describe('useAuth Hook', () => {
  let queryClient: QueryClient;
  let wrapper: any;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );

    jest.clearAllMocks();
  });

  test('should provide initial auth state', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.user).toBeNull();
    expect(result.current.isLoading).toBe(true);
    expect(result.current.error).toBeNull();
    expect(result.current.loginMutation).toBeDefined();
    expect(result.current.logoutMutation).toBeDefined();
    expect(result.current.registerMutation).toBeDefined();
  });

  test('should handle successful login', async () => {
    const mockUser = {
      id: 1,
      name: 'John Doe',
      email: 'john@example.com',
      username: 'johndoe',
      role: USER_ROLES.FACULTY,
    };

    const mockApiRequest = require('../../../client/src/lib/queryClient').apiRequest;
    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve(mockUser),
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      result.current.loginMutation.mutate({
        username: 'johndoe',
        password: 'password123',
      });
    });

    await waitFor(() => {
      expect(result.current.loginMutation.isSuccess).toBe(true);
    });

    expect(mockApiRequest).toHaveBeenCalledWith('POST', '/api/login', {
      username: 'johndoe',
      password: 'password123',
    });
  });

  test('should handle failed login', async () => {
    const mockApiRequest = require('../../../client/src/lib/queryClient').apiRequest;
    mockApiRequest.mockRejectedValue(new Error('Invalid credentials'));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      result.current.loginMutation.mutate({
        username: 'invalid',
        password: 'wrong',
      });
    });

    await waitFor(() => {
      expect(result.current.loginMutation.isError).toBe(true);
    });

    expect(result.current.loginMutation.error?.message).toBe('Invalid credentials');
  });

  test('should handle successful registration', async () => {
    const mockUser = {
      id: 1,
      name: 'Jane Smith',
      email: 'jane@example.com',
      username: 'janesmith',
      role: USER_ROLES.STUDENT,
    };

    const mockApiRequest = require('../../../client/src/lib/queryClient').apiRequest;
    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve(mockUser),
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    const registrationData = {
      name: 'Jane Smith',
      email: 'jane@example.com',
      username: 'janesmith',
      password: 'password123',
      role: USER_ROLES.STUDENT,
      instituteId: 1,
    };

    await waitFor(() => {
      result.current.registerMutation.mutate(registrationData);
    });

    await waitFor(() => {
      expect(result.current.registerMutation.isSuccess).toBe(true);
    });

    expect(mockApiRequest).toHaveBeenCalledWith('POST', '/api/register', registrationData);
  });

  test('should handle successful logout', async () => {
    const mockApiRequest = require('../../../client/src/lib/queryClient').apiRequest;
    mockApiRequest.mockResolvedValue({});

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      result.current.logoutMutation.mutate();
    });

    await waitFor(() => {
      expect(result.current.logoutMutation.isSuccess).toBe(true);
    });

    expect(mockApiRequest).toHaveBeenCalledWith('POST', '/api/logout');
  });

  test('should throw error when used outside AuthProvider', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.error).toBeDefined();
    expect(result.error?.message).toBe('useAuth must be used within an AuthProvider');
  });

  test('should handle network errors gracefully', async () => {
    const mockApiRequest = require('../../../client/src/lib/queryClient').apiRequest;
    mockApiRequest.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      result.current.loginMutation.mutate({
        username: 'test',
        password: 'test',
      });
    });

    await waitFor(() => {
      expect(result.current.loginMutation.isError).toBe(true);
    });

    expect(result.current.loginMutation.error?.message).toBe('Network error');
  });

  test('should update query cache on successful login', async () => {
    const mockUser = {
      id: 1,
      name: 'John Doe',
      role: USER_ROLES.FACULTY,
    };

    const mockApiRequest = require('../../../client/src/lib/queryClient').apiRequest;
    const mockQueryClient = require('../../../client/src/lib/queryClient').queryClient;
    
    mockApiRequest.mockResolvedValue({
      json: () => Promise.resolve(mockUser),
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      result.current.loginMutation.mutate({
        username: 'johndoe',
        password: 'password123',
      });
    });

    await waitFor(() => {
      expect(result.current.loginMutation.isSuccess).toBe(true);
    });

    expect(mockQueryClient.setQueryData).toHaveBeenCalledWith(['/api/user'], mockUser);
  });

  test('should clear query cache on logout', async () => {
    const mockApiRequest = require('../../../client/src/lib/queryClient').apiRequest;
    const mockQueryClient = require('../../../client/src/lib/queryClient').queryClient;
    
    mockApiRequest.mockResolvedValue({});

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      result.current.logoutMutation.mutate();
    });

    await waitFor(() => {
      expect(result.current.logoutMutation.isSuccess).toBe(true);
    });

    expect(mockQueryClient.setQueryData).toHaveBeenCalledWith(['/api/user'], null);
  });
});