import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import bcrypt from 'bcrypt';
import { hashPassword, requireAuth, requireRole, requireInstituteAccess } from '../../server/auth';
import { USER_ROLES } from '../../shared/schema';

// Mock bcrypt
jest.mock('bcrypt');

describe('Authentication Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Password Hashing', () => {
    test('should hash password correctly', async () => {
      const mockHashedPassword = 'hashedpassword123';
      (bcrypt.hash as jest.Mock).mockResolvedValue(mockHashedPassword);

      const result = await hashPassword('plainpassword');

      expect(bcrypt.hash).toHaveBeenCalledWith('plainpassword', 12);
      expect(result).toBe(mockHashedPassword);
    });

    test('should handle hashing errors', async () => {
      (bcrypt.hash as jest.Mock).mockRejectedValue(new Error('Hashing failed'));

      await expect(hashPassword('plainpassword')).rejects.toThrow('Hashing failed');
    });
  });

  describe('requireAuth Middleware', () => {
    let mockReq: any;
    let mockRes: any;
    let mockNext: any;

    beforeEach(() => {
      mockReq = {
        isAuthenticated: jest.fn(),
        sessionID: 'test-session-id',
        headers: {
          cookie: 'session=test-cookie'
        }
      };
      mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      mockNext = jest.fn();
    });

    test('should allow authenticated user to proceed', () => {
      mockReq.isAuthenticated.mockReturnValue(true);

      requireAuth(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    test('should reject unauthenticated user', () => {
      mockReq.isAuthenticated.mockReturnValue(false);

      requireAuth(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'Authentication required' });
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('should handle missing authentication method', () => {
      mockReq.isAuthenticated = undefined;

      requireAuth(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'Authentication required' });
    });
  });

  describe('requireRole Middleware', () => {
    let mockReq: any;
    let mockRes: any;
    let mockNext: any;

    beforeEach(() => {
      mockReq = {
        user: {
          id: 1,
          role: USER_ROLES.FACULTY,
          instituteId: 1
        }
      };
      mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      mockNext = jest.fn();
    });

    test('should allow user with correct role', () => {
      const middleware = requireRole([USER_ROLES.FACULTY, USER_ROLES.INSTITUTE_ADMIN]);

      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    test('should reject user with incorrect role', () => {
      const middleware = requireRole([USER_ROLES.SUPER_ADMIN]);

      middleware(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'Insufficient permissions' });
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('should reject request with no user', () => {
      mockReq.user = undefined;
      const middleware = requireRole([USER_ROLES.FACULTY]);

      middleware(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'Authentication required' });
    });

    test('should allow super admin access to all roles', () => {
      mockReq.user.role = USER_ROLES.SUPER_ADMIN;
      const middleware = requireRole([USER_ROLES.FACULTY]);

      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('requireInstituteAccess Middleware', () => {
    let mockReq: any;
    let mockRes: any;
    let mockNext: any;

    beforeEach(() => {
      mockReq = {
        user: {
          id: 1,
          role: USER_ROLES.INSTITUTE_ADMIN,
          instituteId: 1
        },
        params: {
          id: '1'
        }
      };
      mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      mockNext = jest.fn();
    });

    test('should allow super admin access to any institute', () => {
      mockReq.user.role = USER_ROLES.SUPER_ADMIN;
      mockReq.params.id = '2';

      requireInstituteAccess(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    test('should allow institute admin access to their own institute', () => {
      mockReq.user.role = USER_ROLES.INSTITUTE_ADMIN;
      mockReq.user.instituteId = 1;
      mockReq.params.id = '1';

      requireInstituteAccess(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    test('should reject institute admin access to different institute', () => {
      mockReq.user.role = USER_ROLES.INSTITUTE_ADMIN;
      mockReq.user.instituteId = 1;
      mockReq.params.id = '2';

      requireInstituteAccess(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'Access denied to this institute' });
    });

    test('should allow faculty access to their own institute', () => {
      mockReq.user.role = USER_ROLES.FACULTY;
      mockReq.user.instituteId = 1;
      mockReq.params.id = '1';

      requireInstituteAccess(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    test('should handle missing institute ID in params', () => {
      mockReq.params = {};

      requireInstituteAccess(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'Institute ID required' });
    });

    test('should handle user without institute ID', () => {
      mockReq.user.instituteId = null;
      mockReq.user.role = USER_ROLES.FACULTY;

      requireInstituteAccess(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'User not associated with any institute' });
    });

    test('should handle invalid institute ID format', () => {
      mockReq.params.id = 'invalid';

      requireInstituteAccess(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'Invalid institute ID' });
    });
  });

  describe('Error Handling', () => {
    test('should handle unexpected errors in requireAuth', () => {
      const mockReq: any = {
        isAuthenticated: jest.fn().mockImplementation(() => {
          throw new Error('Unexpected error');
        })
      };
      const mockRes: any = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const mockNext = jest.fn();

      requireAuth(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'Internal server error' });
    });

    test('should handle unexpected errors in requireRole', () => {
      const mockReq: any = {
        user: {
          get role() {
            throw new Error('Unexpected error');
          }
        }
      };
      const mockRes: any = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const mockNext = jest.fn();

      const middleware = requireRole([USER_ROLES.FACULTY]);
      middleware(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'Internal server error' });
    });
  });
});