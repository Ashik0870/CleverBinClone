import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { facultyRouter } from '../../server/faculty-routes';
import { USER_ROLES } from '../../shared/schema';

// Mock dependencies
jest.mock('../../server/storage');
jest.mock('../../server/auth');
jest.mock('../../server/db');

describe('Faculty Routes Tests', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    
    // Mock authentication middleware
    const mockAuth = require('../../server/auth');
    mockAuth.requireAuth = jest.fn((req, res, next) => {
      req.user = { id: 1, role: USER_ROLES.INSTITUTE_ADMIN, instituteId: 1 };
      next();
    });
    mockAuth.requireRole = jest.fn(() => (req, res, next) => next());

    // Mock storage
    const mockStorage = require('../../server/storage');
    mockStorage.storage = {
      assignSubjectToFaculty: jest.fn(),
      removeFacultySubjectAssignment: jest.fn(),
      getFacultySubjectAssignments: jest.fn(),
      getSubjectFacultyAssignments: jest.fn()
    };

    // Mock database
    const mockDb = require('../../server/db');
    mockDb.db = {
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          leftJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue([])
          }),
          where: jest.fn().mockReturnValue([])
        })
      })
    };

    app.use('/api', facultyRouter);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/faculty/subject-assignments/:userId', () => {
    test('should return faculty subject assignments', async () => {
      const assignments = [
        {
          id: 1,
          userId: 1,
          subjectId: 1,
          instituteId: 1,
          subjectName: 'Mathematics',
          subjectCode: 'MATH101'
        }
      ];

      const mockDb = require('../../server/db').db;
      mockDb.select().from().leftJoin().where.mockReturnValue(assignments);

      const response = await request(app)
        .get('/api/faculty/subject-assignments/1');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(assignments);
    });

    test('should allow faculty to view their own assignments', async () => {
      const assignments = [
        {
          id: 1,
          userId: 1,
          subjectId: 1,
          instituteId: 1,
          subjectName: 'Mathematics',
          subjectCode: 'MATH101'
        }
      ];

      // Mock as faculty user viewing their own assignments
      const mockAuth = require('../../server/auth');
      mockAuth.requireAuth = jest.fn((req, res, next) => {
        req.user = { id: 1, role: USER_ROLES.FACULTY, instituteId: 1 };
        next();
      });

      const mockDb = require('../../server/db').db;
      mockDb.select().from().leftJoin().where.mockReturnValue(assignments);

      const response = await request(app)
        .get('/api/faculty/subject-assignments/1');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(assignments);
    });

    test('should reject faculty viewing other faculty assignments', async () => {
      // Mock as faculty user trying to view another faculty's assignments
      const mockAuth = require('../../server/auth');
      mockAuth.requireAuth = jest.fn((req, res, next) => {
        req.user = { id: 1, role: USER_ROLES.FACULTY, instituteId: 1 };
        next();
      });

      const response = await request(app)
        .get('/api/faculty/subject-assignments/2');

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Forbidden. Faculty can only access their own assignments');
    });

    test('should handle database errors', async () => {
      const mockDb = require('../../server/db').db;
      mockDb.select.mockImplementation(() => {
        throw new Error('Database error');
      });

      const response = await request(app)
        .get('/api/faculty/subject-assignments/1');

      expect(response.status).toBe(500);
      expect(response.body.message).toBe('Internal server error');
    });
  });

  describe('GET /api/subject/:subjectId/faculty', () => {
    test('should return faculty assigned to subject', async () => {
      const assignments = [
        {
          assignmentId: 1,
          userId: 1,
          subjectId: 1,
          instituteId: 1,
          userName: 'John Doe',
          userEmail: 'john@example.com',
          username: 'johndoe'
        }
      ];

      const mockDb = require('../../server/db').db;
      mockDb.select().from().leftJoin().where.mockReturnValue(assignments);

      const response = await request(app)
        .get('/api/subject/1/faculty');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(assignments);
    });

    test('should handle empty results', async () => {
      const mockDb = require('../../server/db').db;
      mockDb.select().from().leftJoin().where.mockReturnValue([]);

      const response = await request(app)
        .get('/api/subject/1/faculty');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });
  });

  describe('POST /api/faculty/subject-assignment', () => {
    test('should create faculty subject assignment', async () => {
      const newAssignment = {
        id: 1,
        userId: 1,
        subjectId: 1,
        instituteId: 1,
        createdBy: 1,
        createdAt: new Date()
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.assignSubjectToFaculty.mockResolvedValue(newAssignment);

      // Mock database check for existing assignment
      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([]);

      const assignmentData = {
        userId: 1,
        subjectId: 1,
        instituteId: 1
      };

      const response = await request(app)
        .post('/api/faculty/subject-assignment')
        .send(assignmentData);

      expect(response.status).toBe(201);
      expect(response.body).toEqual(newAssignment);
      expect(mockStorage.assignSubjectToFaculty).toHaveBeenCalledWith({
        userId: 1,
        subjectId: 1,
        instituteId: 1,
        createdBy: 1
      });
    });

    test('should reject duplicate assignment', async () => {
      // Mock existing assignment
      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([{ id: 1 }]);

      const assignmentData = {
        userId: 1,
        subjectId: 1,
        instituteId: 1
      };

      const response = await request(app)
        .post('/api/faculty/subject-assignment')
        .send(assignmentData);

      expect(response.status).toBe(409);
      expect(response.body.message).toBe('This faculty is already assigned to this subject');
    });

    test('should reject missing required fields', async () => {
      const incompleteData = {
        userId: 1
        // Missing subjectId and instituteId
      };

      const response = await request(app)
        .post('/api/faculty/subject-assignment')
        .send(incompleteData);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('userId, subjectId, and instituteId are required');
    });

    test('should handle storage errors', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.assignSubjectToFaculty.mockRejectedValue(new Error('Storage error'));

      // Mock no existing assignment
      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([]);

      const assignmentData = {
        userId: 1,
        subjectId: 1,
        instituteId: 1
      };

      const response = await request(app)
        .post('/api/faculty/subject-assignment')
        .send(assignmentData);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe('Internal server error');
    });
  });

  describe('DELETE /api/faculty/subject-assignment/:id', () => {
    test('should remove faculty subject assignment', async () => {
      // Mock existing assignment
      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([{ id: 1, userId: 1, subjectId: 1 }]);

      const mockStorage = require('../../server/storage').storage;
      mockStorage.removeFacultySubjectAssignment.mockResolvedValue(undefined);

      const response = await request(app)
        .delete('/api/faculty/subject-assignment/1');

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Assignment removed successfully');
      expect(mockStorage.removeFacultySubjectAssignment).toHaveBeenCalledWith(1);
    });

    test('should return 404 for non-existent assignment', async () => {
      // Mock no existing assignment
      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([]);

      const response = await request(app)
        .delete('/api/faculty/subject-assignment/999');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Assignment not found');
    });

    test('should handle storage errors during deletion', async () => {
      // Mock existing assignment
      const mockDb = require('../../server/db').db;
      mockDb.select().from().where.mockReturnValue([{ id: 1 }]);

      const mockStorage = require('../../server/storage').storage;
      mockStorage.removeFacultySubjectAssignment.mockRejectedValue(new Error('Deletion failed'));

      const response = await request(app)
        .delete('/api/faculty/subject-assignment/1');

      expect(response.status).toBe(500);
      expect(response.body.message).toBe('Internal server error');
    });
  });

  describe('GET /api/faculty/:userId/available-subjects/:instituteId', () => {
    test('should return available subjects for faculty assignment', async () => {
      const availableSubjects = [
        { id: 1, name: 'Mathematics', code: 'MATH101' },
        { id: 2, name: 'Physics', code: 'PHY101' }
      ];

      const mockDb = require('../../server/db').db;
      // Mock assigned subjects query returning empty
      mockDb.select().from().where
        .mockReturnValueOnce([]) // First call for assigned subjects
        .mockReturnValueOnce(availableSubjects); // Second call for available subjects

      const response = await request(app)
        .get('/api/faculty/1/available-subjects/1');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(availableSubjects);
    });

    test('should filter out already assigned subjects', async () => {
      const assignedSubjects = [{ subjectId: 1 }, { subjectId: 2 }];
      const availableSubjects = [
        { id: 3, name: 'Chemistry', code: 'CHEM101' }
      ];

      const mockDb = require('../../server/db').db;
      mockDb.select().from().where
        .mockReturnValueOnce(assignedSubjects) // First call for assigned subjects
        .mockReturnValueOnce(availableSubjects); // Second call for available subjects

      const response = await request(app)
        .get('/api/faculty/1/available-subjects/1');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(availableSubjects);
    });

    test('should handle database errors', async () => {
      const mockDb = require('../../server/db').db;
      mockDb.select.mockImplementation(() => {
        throw new Error('Database error');
      });

      const response = await request(app)
        .get('/api/faculty/1/available-subjects/1');

      expect(response.status).toBe(500);
      expect(response.body.message).toBe('Internal server error');
    });
  });

  describe('Authorization Tests', () => {
    test('should require admin role for assignment creation', async () => {
      // Mock as faculty user (should be rejected)
      const mockAuth = require('../../server/auth');
      mockAuth.requireRole = jest.fn(() => (req, res, next) => {
        return res.status(403).json({ message: 'Insufficient permissions' });
      });

      const assignmentData = {
        userId: 1,
        subjectId: 1,
        instituteId: 1
      };

      const response = await request(app)
        .post('/api/faculty/subject-assignment')
        .send(assignmentData);

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Insufficient permissions');
    });

    test('should require admin role for assignment deletion', async () => {
      // Mock as faculty user (should be rejected)
      const mockAuth = require('../../server/auth');
      mockAuth.requireRole = jest.fn(() => (req, res, next) => {
        return res.status(403).json({ message: 'Insufficient permissions' });
      });

      const response = await request(app)
        .delete('/api/faculty/subject-assignment/1');

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Insufficient permissions');
    });

    test('should allow super admin access to all endpoints', async () => {
      const mockAuth = require('../../server/auth');
      mockAuth.requireAuth = jest.fn((req, res, next) => {
        req.user = { id: 1, role: USER_ROLES.SUPER_ADMIN, instituteId: null };
        next();
      });

      const assignments = [
        {
          id: 1,
          userId: 1,
          subjectId: 1,
          instituteId: 1,
          subjectName: 'Mathematics',
          subjectCode: 'MATH101'
        }
      ];

      const mockDb = require('../../server/db').db;
      mockDb.select().from().leftJoin().where.mockReturnValue(assignments);

      const response = await request(app)
        .get('/api/faculty/subject-assignments/1');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(assignments);
    });
  });
});