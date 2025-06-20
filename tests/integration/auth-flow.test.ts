import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import session from 'express-session';
import { registerRoutes } from '../../server/routes';
import { USER_ROLES } from '../../shared/schema';

// Mock dependencies for integration test
jest.mock('../../server/storage');
jest.mock('../../server/db');
jest.mock('bcrypt');

describe('Authentication Flow Integration Tests', () => {
  let app: express.Application;
  let server: any;

  beforeEach(async () => {
    app = express();
    app.use(express.json());
    
    // Setup session for integration testing
    app.use(session({
      secret: 'test-secret',
      resave: false,
      saveUninitialized: false,
      store: new (require('memorystore')(session))({
        checkPeriod: 86400000
      })
    }));

    // Mock bcrypt
    const bcrypt = require('bcrypt');
    bcrypt.compare = jest.fn().mockResolvedValue(true);
    bcrypt.hash = jest.fn().mockResolvedValue('hashedpassword');

    // Mock database operations
    const mockDb = require('../../server/db');
    mockDb.db = {
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue([])
        })
      }),
      insert: jest.fn().mockReturnValue({
        values: jest.fn().mockReturnValue({
          returning: jest.fn().mockReturnValue([])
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

    server = await registerRoutes(app);
  });

  afterEach(() => {
    if (server) {
      server.close();
    }
    jest.clearAllMocks();
  });

  describe('Complete Authentication Flow', () => {
    test('should complete registration -> login -> protected route access flow', async () => {
      const mockUser = {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        password: 'hashedpassword',
        role: USER_ROLES.FACULTY,
        instituteId: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Mock database responses for registration
      const mockDb = require('../../server/db').db;
      mockDb.select().from().where
        .mockReturnValueOnce([]) // No existing user check
        .mockReturnValueOnce([mockUser]) // User found for login
        .mockReturnValueOnce([mockUser]); // User found for protected route

      mockDb.insert().values().returning.mockReturnValue([mockUser]);
      mockDb.update().set().where().returning.mockReturnValue([mockUser]);

      // Step 1: Register new user
      const registrationData = {
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        password: 'password123',
        role: USER_ROLES.FACULTY,
        instituteId: 1
      };

      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send(registrationData);

      expect(registerResponse.status).toBe(201);
      expect(registerResponse.body.message).toBe('User registered successfully');

      // Step 2: Login with registered user
      const loginData = {
        username: 'johndoe',
        password: 'password123'
      };

      const agent = request.agent(app);
      const loginResponse = await agent
        .post('/api/auth/login')
        .send(loginData);

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.message).toBe('Login successful');
      expect(loginResponse.body.user.username).toBe('johndoe');

      // Step 3: Access protected route with session
      const protectedResponse = await agent
        .get('/api/auth/user');

      expect(protectedResponse.status).toBe(200);
      expect(protectedResponse.body.user.username).toBe('johndoe');

      // Step 4: Logout
      const logoutResponse = await agent
        .get('/api/auth/logout');

      expect(logoutResponse.status).toBe(200);
      expect(logoutResponse.body.message).toBe('Logged out successfully');

      // Step 5: Try to access protected route after logout
      const unauthorizedResponse = await agent
        .get('/api/auth/user');

      expect(unauthorizedResponse.status).toBe(401);
    });

    test('should handle failed login attempts', async () => {
      const bcrypt = require('bcrypt');
      bcrypt.compare.mockResolvedValue(false); // Wrong password

      const mockUser = {
        id: 1,
        username: 'johndoe',
        password: 'hashedpassword',
        isActive: true
      };

      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([mockUser]);

      const loginData = {
        username: 'johndoe',
        password: 'wrongpassword'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData);

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Invalid username or password');
    });

    test('should prevent access for inactive users', async () => {
      const mockUser = {
        id: 1,
        username: 'johndoe',
        password: 'hashedpassword',
        isActive: false // Inactive user
      };

      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([mockUser]);

      const loginData = {
        username: 'johndoe',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData);

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Account is deactivated');
    });
  });

  describe('Role-based Access Control Integration', () => {
    test('should enforce role-based access to admin routes', async () => {
      const facultyUser = {
        id: 1,
        username: 'faculty',
        password: 'hashedpassword',
        role: USER_ROLES.FACULTY,
        isActive: true
      };

      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([facultyUser]);

      const agent = request.agent(app);

      // Login as faculty
      await agent
        .post('/api/auth/login')
        .send({ username: 'faculty', password: 'password123' });

      // Try to access admin-only route
      const response = await agent
        .get('/api/institutes');

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Insufficient permissions');
    });

    test('should allow super admin access to all routes', async () => {
      const superAdminUser = {
        id: 1,
        username: 'superadmin',
        password: 'hashedpassword',
        role: USER_ROLES.SUPER_ADMIN,
        isActive: true
      };

      const mockDb = require('../../server/db').db;
      mockDb.select().from().where
        .mockReturnValueOnce([superAdminUser]) // Login
        .mockReturnValueOnce([superAdminUser]) // Protected route access
        .mockReturnValueOnce([]); // Empty institutes list

      const agent = request.agent(app);

      // Login as super admin
      await agent
        .post('/api/auth/login')
        .send({ username: 'superadmin', password: 'password123' });

      // Access admin route
      const response = await agent
        .get('/api/institutes');

      expect(response.status).toBe(200);
    });
  });

  describe('Session Management Integration', () => {
    test('should maintain session across requests', async () => {
      const mockUser = {
        id: 1,
        username: 'johndoe',
        password: 'hashedpassword',
        role: USER_ROLES.FACULTY,
        isActive: true
      };

      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([mockUser]);
      mockDb.update().set().where().returning.mockReturnValue([mockUser]);

      const agent = request.agent(app);

      // Login
      const loginResponse = await agent
        .post('/api/auth/login')
        .send({ username: 'johndoe', password: 'password123' });

      expect(loginResponse.status).toBe(200);

      // Make multiple authenticated requests
      const request1 = await agent.get('/api/auth/user');
      const request2 = await agent.get('/api/auth/user');
      const request3 = await agent.get('/api/auth/user');

      expect(request1.status).toBe(200);
      expect(request2.status).toBe(200);
      expect(request3.status).toBe(200);

      // All should return the same user
      expect(request1.body.user.username).toBe('johndoe');
      expect(request2.body.user.username).toBe('johndoe');
      expect(request3.body.user.username).toBe('johndoe');
    });

    test('should handle concurrent sessions', async () => {
      const mockUser = {
        id: 1,
        username: 'johndoe',
        password: 'hashedpassword',
        role: USER_ROLES.FACULTY,
        isActive: true
      };

      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([mockUser]);
      mockDb.update().set().where().returning.mockReturnValue([mockUser]);

      // Create two separate agents (different sessions)
      const agent1 = request.agent(app);
      const agent2 = request.agent(app);

      // Login with both agents
      const login1 = await agent1
        .post('/api/auth/login')
        .send({ username: 'johndoe', password: 'password123' });

      const login2 = await agent2
        .post('/api/auth/login')
        .send({ username: 'johndoe', password: 'password123' });

      expect(login1.status).toBe(200);
      expect(login2.status).toBe(200);

      // Both should be able to access protected routes
      const protected1 = await agent1.get('/api/auth/user');
      const protected2 = await agent2.get('/api/auth/user');

      expect(protected1.status).toBe(200);
      expect(protected2.status).toBe(200);

      // Logout one session
      await agent1.get('/api/auth/logout');

      // Agent1 should be logged out, agent2 should still work
      const afterLogout1 = await agent1.get('/api/auth/user');
      const afterLogout2 = await agent2.get('/api/auth/user');

      expect(afterLogout1.status).toBe(401);
      expect(afterLogout2.status).toBe(200);
    });
  });
});