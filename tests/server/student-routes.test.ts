import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { studentRouter } from '../../server/student-routes';
import { USER_ROLES, STUDENT_ATTEMPT_STATUS } from '../../shared/schema';

// Mock dependencies
jest.mock('../../server/storage');
jest.mock('../../server/auth');

describe('Student Routes Tests', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    
    // Mock authentication middleware
    const mockAuth = require('../../server/auth');
    mockAuth.requireAuth = jest.fn((req, res, next) => {
      req.user = { id: 1, role: USER_ROLES.STUDENT, instituteId: 1 };
      next();
    });
    mockAuth.requireRole = jest.fn(() => (req, res, next) => next());

    // Mock storage
    const mockStorage = require('../../server/storage');
    mockStorage.storage = {
      listQuestionPapers: jest.fn(),
      getQuestionPaper: jest.fn(),
      listPaperQuestions: jest.fn(),
      createStudentAttempt: jest.fn(),
      getStudentAttempt: jest.fn(),
      updateStudentAttempt: jest.fn(),
      listStudentAttempts: jest.fn(),
      createStudentResponse: jest.fn(),
      listStudentResponses: jest.fn(),
      getStudentPerformance: jest.fn()
    };

    app.use('/api', studentRouter);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/student/papers', () => {
    test('should return available papers for student', async () => {
      const papers = [
        { id: 1, title: 'Math Test 1', status: 'APPROVED', duration: 60 },
        { id: 2, title: 'Physics Quiz', status: 'APPROVED', duration: 45 }
      ];

      const mockStorage = require('../../server/storage').storage;
      mockStorage.listQuestionPapers.mockResolvedValue(papers);

      const response = await request(app)
        .get('/api/student/papers');

      expect(response.status).toBe(200);
      expect(response.body.papers).toEqual(papers);
      expect(mockStorage.listQuestionPapers).toHaveBeenCalledWith({
        instituteId: 1,
        status: 'APPROVED'
      });
    });

    test('should handle empty papers list', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.listQuestionPapers.mockResolvedValue([]);

      const response = await request(app)
        .get('/api/student/papers');

      expect(response.status).toBe(200);
      expect(response.body.papers).toEqual([]);
    });

    test('should handle storage errors', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.listQuestionPapers.mockRejectedValue(new Error('Storage error'));

      const response = await request(app)
        .get('/api/student/papers');

      expect(response.status).toBe(500);
      expect(response.body.message).toBe('Error fetching papers');
    });
  });

  describe('GET /api/student/papers/:id', () => {
    test('should return specific paper details', async () => {
      const paper = {
        id: 1,
        title: 'Math Test 1',
        description: 'Basic math test',
        duration: 60,
        totalMarks: 100,
        status: 'APPROVED'
      };

      const questions = [
        { id: 1, content: 'What is 2+2?', marks: 2 },
        { id: 2, content: 'What is 3+3?', marks: 3 }
      ];

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getQuestionPaper.mockResolvedValue(paper);
      mockStorage.listPaperQuestions.mockResolvedValue(questions);

      const response = await request(app)
        .get('/api/student/papers/1');

      expect(response.status).toBe(200);
      expect(response.body.paper).toEqual(paper);
      expect(response.body.questions).toEqual(questions);
    });

    test('should return 404 for non-existent paper', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getQuestionPaper.mockResolvedValue(undefined);

      const response = await request(app)
        .get('/api/student/papers/999');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Paper not found');
    });

    test('should reject access to non-approved papers', async () => {
      const paper = {
        id: 1,
        title: 'Draft Paper',
        status: 'DRAFT'
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getQuestionPaper.mockResolvedValue(paper);

      const response = await request(app)
        .get('/api/student/papers/1');

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Paper not available for students');
    });
  });

  describe('POST /api/student/attempts', () => {
    test('should create new student attempt', async () => {
      const paper = {
        id: 1,
        title: 'Math Test 1',
        status: 'APPROVED',
        totalMarks: 100
      };

      const questions = [
        { id: 1, content: 'Question 1', marks: 5 },
        { id: 2, content: 'Question 2', marks: 5 }
      ];

      const newAttempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        instituteId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS,
        totalQuestions: 2,
        answeredQuestions: 0,
        score: 0,
        maxScore: 100,
        startTime: new Date()
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getQuestionPaper.mockResolvedValue(paper);
      mockStorage.listPaperQuestions.mockResolvedValue(questions);
      mockStorage.createStudentAttempt.mockResolvedValue(newAttempt);

      const response = await request(app)
        .post('/api/student/attempts')
        .send({ paperId: 1 });

      expect(response.status).toBe(201);
      expect(response.body.attempt).toEqual(newAttempt);
      expect(mockStorage.createStudentAttempt).toHaveBeenCalledWith({
        studentId: 1,
        paperId: 1,
        instituteId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS,
        totalQuestions: 2,
        answeredQuestions: 0,
        score: 0,
        maxScore: 100
      });
    });

    test('should reject attempt on non-existent paper', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getQuestionPaper.mockResolvedValue(undefined);

      const response = await request(app)
        .post('/api/student/attempts')
        .send({ paperId: 999 });

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Paper not found');
    });

    test('should reject attempt on non-approved paper', async () => {
      const paper = {
        id: 1,
        title: 'Draft Paper',
        status: 'DRAFT'
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getQuestionPaper.mockResolvedValue(paper);

      const response = await request(app)
        .post('/api/student/attempts')
        .send({ paperId: 1 });

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Paper not available for attempts');
    });

    test('should require paperId', async () => {
      const response = await request(app)
        .post('/api/student/attempts')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Paper ID is required');
    });
  });

  describe('GET /api/student/attempts/:id', () => {
    test('should return student attempt details', async () => {
      const attempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS,
        totalQuestions: 10,
        answeredQuestions: 5
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentAttempt.mockResolvedValue(attempt);

      const response = await request(app)
        .get('/api/student/attempts/1');

      expect(response.status).toBe(200);
      expect(response.body.attempt).toEqual(attempt);
    });

    test('should return 404 for non-existent attempt', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentAttempt.mockResolvedValue(undefined);

      const response = await request(app)
        .get('/api/student/attempts/999');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Attempt not found');
    });

    test('should reject access to other students attempts', async () => {
      const attempt = {
        id: 1,
        studentId: 2, // Different student
        paperId: 1
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentAttempt.mockResolvedValue(attempt);

      const response = await request(app)
        .get('/api/student/attempts/1');

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Access denied to this attempt');
    });
  });

  describe('POST /api/student/responses', () => {
    test('should create student response', async () => {
      const attempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS
      };

      const newResponse = {
        id: 1,
        attemptId: 1,
        questionId: 1,
        answer: 'Answer text',
        isCorrect: true,
        score: 5,
        submittedAt: new Date()
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentAttempt.mockResolvedValue(attempt);
      mockStorage.createStudentResponse.mockResolvedValue(newResponse);

      const responseData = {
        attemptId: 1,
        questionId: 1,
        answer: 'Answer text'
      };

      const response = await request(app)
        .post('/api/student/responses')
        .send(responseData);

      expect(response.status).toBe(201);
      expect(response.body.response).toEqual(newResponse);
    });

    test('should reject response for completed attempt', async () => {
      const attempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        status: STUDENT_ATTEMPT_STATUS.COMPLETED
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentAttempt.mockResolvedValue(attempt);

      const responseData = {
        attemptId: 1,
        questionId: 1,
        answer: 'Answer text'
      };

      const response = await request(app)
        .post('/api/student/responses')
        .send(responseData);

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Cannot submit response for completed attempt');
    });

    test('should reject response for other students attempt', async () => {
      const attempt = {
        id: 1,
        studentId: 2, // Different student
        paperId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentAttempt.mockResolvedValue(attempt);

      const responseData = {
        attemptId: 1,
        questionId: 1,
        answer: 'Answer text'
      };

      const response = await request(app)
        .post('/api/student/responses')
        .send(responseData);

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Access denied to this attempt');
    });
  });

  describe('POST /api/student/attempts/:id/submit', () => {
    test('should submit attempt successfully', async () => {
      const attempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS,
        totalQuestions: 10,
        answeredQuestions: 8
      };

      const responses = [
        { id: 1, questionId: 1, isCorrect: true, score: 5 },
        { id: 2, questionId: 2, isCorrect: false, score: 0 }
      ];

      const updatedAttempt = {
        ...attempt,
        status: STUDENT_ATTEMPT_STATUS.COMPLETED,
        score: 5,
        endTime: new Date()
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentAttempt.mockResolvedValue(attempt);
      mockStorage.listStudentResponses.mockResolvedValue(responses);
      mockStorage.updateStudentAttempt.mockResolvedValue(updatedAttempt);

      const response = await request(app)
        .post('/api/student/attempts/1/submit');

      expect(response.status).toBe(200);
      expect(response.body.attempt).toEqual(updatedAttempt);
      expect(mockStorage.updateStudentAttempt).toHaveBeenCalledWith(1, {
        status: STUDENT_ATTEMPT_STATUS.COMPLETED,
        score: 5,
        endTime: expect.any(Date)
      });
    });

    test('should reject submission of already completed attempt', async () => {
      const attempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        status: STUDENT_ATTEMPT_STATUS.COMPLETED
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentAttempt.mockResolvedValue(attempt);

      const response = await request(app)
        .post('/api/student/attempts/1/submit');

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Attempt already completed');
    });

    test('should reject submission of other students attempt', async () => {
      const attempt = {
        id: 1,
        studentId: 2, // Different student
        paperId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentAttempt.mockResolvedValue(attempt);

      const response = await request(app)
        .post('/api/student/attempts/1/submit');

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Access denied to this attempt');
    });
  });

  describe('GET /api/student/analytics', () => {
    test('should return student performance analytics', async () => {
      const analytics = {
        totalAttempts: 5,
        completedAttempts: 4,
        averageScore: 85.5,
        subjectPerformance: [
          { subject: 'Mathematics', averageScore: 90, attempts: 2 },
          { subject: 'Physics', averageScore: 81, attempts: 2 }
        ],
        recentAttempts: [
          { id: 1, paperTitle: 'Math Test 1', score: 85, date: '2023-01-01' }
        ]
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentPerformance.mockResolvedValue(analytics);

      const response = await request(app)
        .get('/api/student/analytics');

      expect(response.status).toBe(200);
      expect(response.body.analytics).toEqual(analytics);
      expect(mockStorage.getStudentPerformance).toHaveBeenCalledWith(1);
    });

    test('should handle storage errors', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentPerformance.mockRejectedValue(new Error('Analytics error'));

      const response = await request(app)
        .get('/api/student/analytics');

      expect(response.status).toBe(500);
      expect(response.body.message).toBe('Error fetching analytics');
    });
  });

  describe('GET /api/student/attempts', () => {
    test('should return student attempts history', async () => {
      const attempts = [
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
      ];

      const mockStorage = require('../../server/storage').storage;
      mockStorage.listStudentAttempts.mockResolvedValue(attempts);

      const response = await request(app)
        .get('/api/student/attempts');

      expect(response.status).toBe(200);
      expect(response.body.attempts).toEqual(attempts);
      expect(mockStorage.listStudentAttempts).toHaveBeenCalledWith({
        studentId: 1,
        instituteId: 1
      });
    });

    test('should handle empty attempts list', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.listStudentAttempts.mockResolvedValue([]);

      const response = await request(app)
        .get('/api/student/attempts');

      expect(response.status).toBe(200);
      expect(response.body.attempts).toEqual([]);
    });
  });

  describe('Authorization and Security', () => {
    test('should require student role for all endpoints', async () => {
      const mockAuth = require('../../server/auth');
      mockAuth.requireRole = jest.fn(() => (req, res, next) => {
        return res.status(403).json({ message: 'Insufficient permissions' });
      });

      const response = await request(app)
        .get('/api/student/papers');

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Insufficient permissions');
    });

    test('should require authentication for all endpoints', async () => {
      const mockAuth = require('../../server/auth');
      mockAuth.requireAuth = jest.fn((req, res, next) => {
        return res.status(401).json({ message: 'Authentication required' });
      });

      const response = await request(app)
        .get('/api/student/papers');

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Authentication required');
    });

    test('should filter papers by student institute', async () => {
      // Mock user from different institute
      const mockAuth = require('../../server/auth');
      mockAuth.requireAuth = jest.fn((req, res, next) => {
        req.user = { id: 1, role: USER_ROLES.STUDENT, instituteId: 2 };
        next();
      });

      const mockStorage = require('../../server/storage').storage;
      mockStorage.listQuestionPapers.mockResolvedValue([]);

      const response = await request(app)
        .get('/api/student/papers');

      expect(response.status).toBe(200);
      expect(mockStorage.listQuestionPapers).toHaveBeenCalledWith({
        instituteId: 2,
        status: 'APPROVED'
      });
    });
  });
});