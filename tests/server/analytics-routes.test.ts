import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { analyticsRouter } from '../../server/analytics-routes';
import { USER_ROLES } from '../../shared/schema';

// Mock dependencies
jest.mock('../../server/storage');
jest.mock('../../server/auth');

describe('Analytics Routes Tests', () => {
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
    mockAuth.requireInstituteAccess = jest.fn((req, res, next) => next());

    // Mock storage
    const mockStorage = require('../../server/storage');
    mockStorage.storage = {
      getStudentPerformanceByInstitute: jest.fn(),
      getStudentPerformanceByPaper: jest.fn(),
      getStudentPerformance: jest.fn(),
      updateStudentResponse: jest.fn()
    };

    app.use('/api', analyticsRouter);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/analytics/institute/:instituteId', () => {
    test('should return institute analytics', async () => {
      const mockAnalytics = {
        totalStudents: 150,
        totalAttempts: 1200,
        averageScore: 78.5,
        subjectPerformance: [
          { subject: 'Mathematics', averageScore: 82, attempts: 400 },
          { subject: 'Physics', averageScore: 75, attempts: 350 }
        ],
        recentActivity: [
          { studentName: 'John Doe', paperTitle: 'Math Test 1', score: 85, date: '2023-01-01' }
        ]
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentPerformanceByInstitute.mockResolvedValue(mockAnalytics);

      const response = await request(app)
        .get('/api/analytics/institute/1');

      expect(response.status).toBe(200);
      expect(response.body.analytics).toEqual(mockAnalytics);
      expect(mockStorage.getStudentPerformanceByInstitute).toHaveBeenCalledWith(1);
    });

    test('should handle storage errors', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentPerformanceByInstitute.mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .get('/api/analytics/institute/1');

      expect(response.status).toBe(500);
      expect(response.body.message).toBe('Error fetching institute analytics');
    });

    test('should validate institute ID parameter', async () => {
      const response = await request(app)
        .get('/api/analytics/institute/invalid');

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Invalid institute ID');
    });
  });

  describe('GET /api/analytics/paper/:paperId', () => {
    test('should return paper analytics', async () => {
      const mockAnalytics = {
        paperInfo: {
          id: 1,
          title: 'Mathematics Test 1',
          totalMarks: 100,
          duration: 60
        },
        totalAttempts: 45,
        completedAttempts: 42,
        averageScore: 76.8,
        scoreDistribution: [
          { range: '90-100', count: 8 },
          { range: '80-89', count: 15 },
          { range: '70-79', count: 12 },
          { range: '60-69', count: 7 }
        ],
        questionAnalysis: [
          { questionId: 1, correctAnswers: 38, incorrectAnswers: 4, averageTime: 120 },
          { questionId: 2, correctAnswers: 35, incorrectAnswers: 7, averageTime: 180 }
        ]
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentPerformanceByPaper.mockResolvedValue(mockAnalytics);

      const response = await request(app)
        .get('/api/analytics/paper/1');

      expect(response.status).toBe(200);
      expect(response.body.analytics).toEqual(mockAnalytics);
      expect(mockStorage.getStudentPerformanceByPaper).toHaveBeenCalledWith(1);
    });

    test('should handle non-existent paper', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentPerformanceByPaper.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/analytics/paper/999');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Paper not found or no analytics available');
    });
  });

  describe('GET /api/analytics/student/:studentId', () => {
    test('should return student analytics', async () => {
      const mockAnalytics = {
        studentInfo: {
          id: 1,
          name: 'John Doe',
          email: 'john@example.com'
        },
        totalAttempts: 8,
        completedAttempts: 7,
        averageScore: 82.3,
        subjectPerformance: [
          { subject: 'Mathematics', averageScore: 88, attempts: 4 },
          { subject: 'Physics', averageScore: 76, attempts: 3 }
        ],
        recentAttempts: [
          { paperId: 1, paperTitle: 'Math Test 1', score: 92, date: '2023-01-01' },
          { paperId: 2, paperTitle: 'Physics Quiz', score: 78, date: '2023-01-02' }
        ],
        progressTrend: [
          { date: '2023-01-01', score: 85 },
          { date: '2023-01-02', score: 78 },
          { date: '2023-01-03', score: 92 }
        ]
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentPerformance.mockResolvedValue(mockAnalytics);

      const response = await request(app)
        .get('/api/analytics/student/1');

      expect(response.status).toBe(200);
      expect(response.body.analytics).toEqual(mockAnalytics);
      expect(mockStorage.getStudentPerformance).toHaveBeenCalledWith(1);
    });

    test('should handle non-existent student', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentPerformance.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/analytics/student/999');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Student not found or no analytics available');
    });
  });

  describe('GET /api/analytics/dashboard/:instituteId', () => {
    test('should return dashboard analytics for institute', async () => {
      const mockAnalytics = {
        overview: {
          totalStudents: 200,
          totalFaculty: 15,
          totalPapers: 45,
          totalAttempts: 2400
        },
        recentActivity: [
          { type: 'paper_created', title: 'New Math Test', faculty: 'Dr. Smith', date: '2023-01-01' },
          { type: 'student_attempt', student: 'John Doe', paper: 'Physics Quiz', score: 85, date: '2023-01-01' }
        ],
        performanceMetrics: {
          averageScore: 77.2,
          completionRate: 0.89,
          popularSubjects: [
            { subject: 'Mathematics', attempts: 800 },
            { subject: 'Physics', attempts: 650 },
            { subject: 'Chemistry', attempts: 550 }
          ]
        },
        monthlyTrends: [
          { month: 'December', attempts: 180, averageScore: 76 },
          { month: 'January', attempts: 220, averageScore: 78 }
        ]
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentPerformanceByInstitute.mockResolvedValue(mockAnalytics);

      const response = await request(app)
        .get('/api/analytics/dashboard/1');

      expect(response.status).toBe(200);
      expect(response.body.analytics).toEqual(mockAnalytics);
    });
  });

  describe('POST /api/analytics/grade/:responseId', () => {
    test('should update response grade', async () => {
      const updatedResponse = {
        id: 1,
        attemptId: 1,
        questionId: 1,
        answer: 'Student answer',
        isCorrect: true,
        score: 8,
        feedback: 'Good answer with minor improvements needed'
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.updateStudentResponse.mockResolvedValue(updatedResponse);

      const gradeData = {
        score: 8,
        feedback: 'Good answer with minor improvements needed',
        isCorrect: true
      };

      const response = await request(app)
        .post('/api/analytics/grade/1')
        .send(gradeData);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Response graded successfully');
      expect(response.body.response).toEqual(updatedResponse);
      expect(mockStorage.updateStudentResponse).toHaveBeenCalledWith(1, gradeData);
    });

    test('should handle invalid grade data', async () => {
      const invalidData = {
        score: -5, // Invalid negative score
        feedback: ''
      };

      const response = await request(app)
        .post('/api/analytics/grade/1')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Invalid grade data');
    });

    test('should handle non-existent response', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.updateStudentResponse.mockResolvedValue(null);

      const gradeData = {
        score: 8,
        feedback: 'Good answer',
        isCorrect: true
      };

      const response = await request(app)
        .post('/api/analytics/grade/999')
        .send(gradeData);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Response not found');
    });

    test('should validate score range', async () => {
      const invalidData = {
        score: 150, // Score too high
        feedback: 'Good answer',
        isCorrect: true
      };

      const response = await request(app)
        .post('/api/analytics/grade/1')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Score must be between 0 and 100');
    });
  });

  describe('Authorization Tests', () => {
    test('should require proper role for institute analytics', async () => {
      const mockAuth = require('../../server/auth');
      mockAuth.requireRole = jest.fn(() => (req, res, next) => {
        return res.status(403).json({ message: 'Insufficient permissions' });
      });

      const response = await request(app)
        .get('/api/analytics/institute/1');

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Insufficient permissions');
    });

    test('should allow super admin access to all analytics', async () => {
      const mockAuth = require('../../server/auth');
      mockAuth.requireAuth = jest.fn((req, res, next) => {
        req.user = { id: 1, role: USER_ROLES.SUPER_ADMIN };
        next();
      });

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getStudentPerformanceByInstitute.mockResolvedValue({});

      const response = await request(app)
        .get('/api/analytics/institute/1');

      expect(response.status).toBe(200);
    });

    test('should restrict institute access based on user institute', async () => {
      const mockAuth = require('../../server/auth');
      mockAuth.requireInstituteAccess = jest.fn((req, res, next) => {
        return res.status(403).json({ message: 'Access denied to this institute' });
      });

      const response = await request(app)
        .get('/api/analytics/institute/2');

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Access denied to this institute');
    });
  });

  describe('Data Validation', () => {
    test('should validate date range parameters', async () => {
      const response = await request(app)
        .get('/api/analytics/institute/1?startDate=invalid&endDate=2023-01-01');

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Invalid date format');
    });

    test('should handle missing required parameters', async () => {
      const response = await request(app)
        .post('/api/analytics/grade/1')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Score is required');
    });

    test('should validate numeric parameters', async () => {
      const response = await request(app)
        .get('/api/analytics/student/abc');

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Invalid student ID');
    });
  });
});