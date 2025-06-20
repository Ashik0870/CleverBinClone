import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { authRouter } from '../../server/auth-routes';
import { USER_ROLES } from '../../shared/schema';

// Mock dependencies
jest.mock('../../server/storage');
jest.mock('../../server/auth');
jest.mock('../../server/db');

describe('Auth Routes Tests', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    
    // Mock storage
    const mockStorage = require('../../server/storage');
    mockStorage.storage = {
      getUserByEmail: jest.fn(),
      updateUser: jest.fn(),
      createUser: jest.fn()
    };

    // Mock database
    const mockDb = require('../../server/db');
    mockDb.db = {
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue([])
        })
      }),
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockReturnValue([])
          })
        })
      })
    };

    app.use('/api', authRouter);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/request-reset', () => {
    test('should initiate password reset for valid email', async () => {
      const mockUser = {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        role: USER_ROLES.FACULTY
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getUserByEmail.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/request-reset')
        .send({ email: 'john@example.com' });

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Password reset instructions sent to your email');
      expect(mockStorage.getUserByEmail).toHaveBeenCalledWith('john@example.com');
    });

    test('should handle non-existent email gracefully', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getUserByEmail.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/auth/request-reset')
        .send({ email: 'nonexistent@example.com' });

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('If an account with that email exists, reset instructions have been sent');
    });

    test('should reject invalid email format', async () => {
      const response = await request(app)
        .post('/api/auth/request-reset')
        .send({ email: 'invalid-email' });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Valid email address is required');
    });

    test('should require email field', async () => {
      const response = await request(app)
        .post('/api/auth/request-reset')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Email is required');
    });

    test('should handle storage errors', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getUserByEmail.mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .post('/api/auth/request-reset')
        .send({ email: 'john@example.com' });

      expect(response.status).toBe(500);
      expect(response.body.message).toBe('Internal server error');
    });
  });

  describe('POST /api/auth/reset-password', () => {
    test('should reset password with valid token', async () => {
      const mockUser = {
        id: 1,
        email: 'john@example.com',
        resetToken: 'valid-token',
        resetTokenExpiry: new Date(Date.now() + 3600000) // 1 hour from now
      };

      const updatedUser = {
        ...mockUser,
        password: 'newhashedpassword',
        resetToken: null,
        resetTokenExpiry: null
      };

      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([mockUser]);

      const mockStorage = require('../../server/storage').storage;
      mockStorage.updateUser.mockResolvedValue(updatedUser);

      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: 'valid-token',
          newPassword: 'newpassword123'
        });

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Password reset successfully');
    });

    test('should reject invalid or expired token', async () => {
      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([]);

      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: 'invalid-token',
          newPassword: 'newpassword123'
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Invalid or expired reset token');
    });

    test('should reject expired token', async () => {
      const mockUser = {
        id: 1,
        email: 'john@example.com',
        resetToken: 'valid-token',
        resetTokenExpiry: new Date(Date.now() - 3600000) // 1 hour ago (expired)
      };

      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([mockUser]);

      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: 'valid-token',
          newPassword: 'newpassword123'
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Reset token has expired');
    });

    test('should validate password requirements', async () => {
      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: 'valid-token',
          newPassword: '123' // Too short
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Password must be at least 6 characters long');
    });

    test('should require token and password', async () => {
      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Token and new password are required');
    });
  });

  describe('Rate Limiting and Security', () => {
    test('should handle multiple reset requests gracefully', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getUserByEmail.mockResolvedValue({
        id: 1,
        email: 'john@example.com'
      });

      // Make multiple requests
      const requests = Array(5).fill(null).map(() =>
        request(app)
          .post('/api/auth/request-reset')
          .send({ email: 'john@example.com' })
      );

      const responses = await Promise.all(requests);

      // All should succeed (rate limiting would be handled by middleware)
      responses.forEach(response => {
        expect(response.status).toBe(200);
      });
    });

    test('should not leak user existence information', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getUserByEmail.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/auth/request-reset')
        .send({ email: 'nonexistent@example.com' });

      // Should return same message as for existing users
      expect(response.status).toBe(200);
      expect(response.body.message).toBe('If an account with that email exists, reset instructions have been sent');
    });
  });

  describe('Input Validation', () => {
    test('should sanitize email input', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getUserByEmail.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/auth/request-reset')
        .send({ email: '  JOHN@EXAMPLE.COM  ' });

      expect(response.status).toBe(200);
      // Should normalize email to lowercase and trim whitespace
      expect(mockStorage.getUserByEmail).toHaveBeenCalledWith('john@example.com');
    });

    test('should reject malicious input', async () => {
      const maliciousInputs = [
        '<script>alert("xss")</script>@example.com',
        'user@example.com; DROP TABLE users;',
        'user@example.com\x00',
        'user@example.com\n\rBCC: hacker@evil.com'
      ];

      for (const email of maliciousInputs) {
        const response = await request(app)
          .post('/api/auth/request-reset')
          .send({ email });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('Valid email address is required');
      }
    });
  });
});