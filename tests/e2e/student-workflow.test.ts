import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { registerRoutes } from '../../server/routes';
import { USER_ROLES, STUDENT_ATTEMPT_STATUS, PAPER_STATUS } from '../../shared/schema';

// Mock dependencies for E2E test
jest.mock('../../server/storage');
jest.mock('../../server/db');
jest.mock('../../server/auth');

describe('Student Workflow E2E Tests', () => {
  let app: express.Application;
  let server: any;

  beforeEach(async () => {
    app = express();
    app.use(express.json());

    // Mock authentication to simulate logged-in student
    const mockAuth = require('../../server/auth');
    mockAuth.requireAuth = jest.fn((req, res, next) => {
      req.user = { id: 1, role: USER_ROLES.STUDENT, instituteId: 1 };
      next();
    });
    mockAuth.requireRole = jest.fn(() => (req, res, next) => next());
    mockAuth.configureAuth = jest.fn();

    // Mock storage with realistic data
    const mockStorage = require('../../server/storage');
    mockStorage.storage = {
      listQuestionPapers: jest.fn(),
      getQuestionPaper: jest.fn(),
      listPaperQuestions: jest.fn(),
      createStudentAttempt: jest.fn(),
      getStudentAttempt: jest.fn(),
      updateStudentAttempt: jest.fn(),
      createStudentResponse: jest.fn(),
      listStudentResponses: jest.fn(),
      getStudentPerformance: jest.fn(),
      listStudentAttempts: jest.fn()
    };

    server = await registerRoutes(app);
  });

  afterEach(() => {
    if (server) {
      server.close();
    }
    jest.clearAllMocks();
  });

  describe('Complete Student Quiz Taking Workflow', () => {
    test('should complete full quiz workflow: browse -> start -> answer -> submit', async () => {
      const mockStorage = require('../../server/storage').storage;

      // Mock data for the workflow
      const mockPapers = [
        {
          id: 1,
          title: 'Mathematics Test 1',
          description: 'Basic algebra and geometry',
          duration: 60,
          totalMarks: 100,
          status: PAPER_STATUS.APPROVED
        },
        {
          id: 2,
          title: 'Physics Quiz',
          description: 'Mechanics and thermodynamics',
          duration: 45,
          totalMarks: 50,
          status: PAPER_STATUS.APPROVED
        }
      ];

      const mockQuestions = [
        {
          id: 1,
          content: 'What is 2 + 2?',
          type: 'MCQ_SINGLE',
          marks: 5,
          options: {
            choices: [
              { id: 'a', text: '3', isCorrect: false },
              { id: 'b', text: '4', isCorrect: true },
              { id: 'c', text: '5', isCorrect: false }
            ]
          }
        },
        {
          id: 2,
          content: 'What is the capital of France?',
          type: 'MCQ_SINGLE',
          marks: 5,
          options: {
            choices: [
              { id: 'a', text: 'London', isCorrect: false },
              { id: 'b', text: 'Paris', isCorrect: true },
              { id: 'c', text: 'Berlin', isCorrect: false }
            ]
          }
        }
      ];

      const mockAttempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        instituteId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS,
        totalQuestions: 2,
        answeredQuestions: 0,
        score: 0,
        maxScore: 10,
        startTime: new Date()
      };

      // Step 1: Browse available papers
      mockStorage.listQuestionPapers.mockResolvedValue(mockPapers);

      const browsePapersResponse = await request(app)
        .get('/api/student/papers');

      expect(browsePapersResponse.status).toBe(200);
      expect(browsePapersResponse.body.papers).toHaveLength(2);
      expect(browsePapersResponse.body.papers[0].title).toBe('Mathematics Test 1');

      // Step 2: View specific paper details
      mockStorage.getQuestionPaper.mockResolvedValue(mockPapers[0]);
      mockStorage.listPaperQuestions.mockResolvedValue(mockQuestions);

      const paperDetailsResponse = await request(app)
        .get('/api/student/papers/1');

      expect(paperDetailsResponse.status).toBe(200);
      expect(paperDetailsResponse.body.paper.title).toBe('Mathematics Test 1');
      expect(paperDetailsResponse.body.questions).toHaveLength(2);

      // Step 3: Start quiz attempt
      mockStorage.createStudentAttempt.mockResolvedValue(mockAttempt);

      const startAttemptResponse = await request(app)
        .post('/api/student/attempts')
        .send({ paperId: 1 });

      expect(startAttemptResponse.status).toBe(201);
      expect(startAttemptResponse.body.attempt.status).toBe(STUDENT_ATTEMPT_STATUS.IN_PROGRESS);

      // Step 4: Submit answers to questions
      const mockResponse1 = {
        id: 1,
        attemptId: 1,
        questionId: 1,
        answer: 'b',
        isCorrect: true,
        score: 5
      };

      const mockResponse2 = {
        id: 2,
        attemptId: 1,
        questionId: 2,
        answer: 'b',
        isCorrect: true,
        score: 5
      };

      mockStorage.getStudentAttempt.mockResolvedValue(mockAttempt);
      mockStorage.createStudentResponse
        .mockResolvedValueOnce(mockResponse1)
        .mockResolvedValueOnce(mockResponse2);

      // Answer question 1
      const answer1Response = await request(app)
        .post('/api/student/responses')
        .send({
          attemptId: 1,
          questionId: 1,
          answer: 'b'
        });

      expect(answer1Response.status).toBe(201);
      expect(answer1Response.body.response.isCorrect).toBe(true);

      // Answer question 2
      const answer2Response = await request(app)
        .post('/api/student/responses')
        .send({
          attemptId: 1,
          questionId: 2,
          answer: 'b'
        });

      expect(answer2Response.status).toBe(201);
      expect(answer2Response.body.response.isCorrect).toBe(true);

      // Step 5: Submit the complete attempt
      const completedAttempt = {
        ...mockAttempt,
        status: STUDENT_ATTEMPT_STATUS.COMPLETED,
        score: 10,
        answeredQuestions: 2,
        endTime: new Date()
      };

      mockStorage.listStudentResponses.mockResolvedValue([mockResponse1, mockResponse2]);
      mockStorage.updateStudentAttempt.mockResolvedValue(completedAttempt);

      const submitAttemptResponse = await request(app)
        .post('/api/student/attempts/1/submit');

      expect(submitAttemptResponse.status).toBe(200);
      expect(submitAttemptResponse.body.attempt.status).toBe(STUDENT_ATTEMPT_STATUS.COMPLETED);
      expect(submitAttemptResponse.body.attempt.score).toBe(10);

      // Step 6: View results and analytics
      const mockAnalytics = {
        totalAttempts: 1,
        completedAttempts: 1,
        averageScore: 100,
        subjectPerformance: [
          { subject: 'Mathematics', averageScore: 100, attempts: 1 }
        ]
      };

      mockStorage.getStudentPerformance.mockResolvedValue(mockAnalytics);

      const analyticsResponse = await request(app)
        .get('/api/student/analytics');

      expect(analyticsResponse.status).toBe(200);
      expect(analyticsResponse.body.analytics.averageScore).toBe(100);
    });

    test('should handle partial completion and resume', async () => {
      const mockStorage = require('../../server/storage').storage;

      const mockAttempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS,
        totalQuestions: 5,
        answeredQuestions: 2,
        score: 0,
        maxScore: 25
      };

      // Student can view their in-progress attempt
      mockStorage.getStudentAttempt.mockResolvedValue(mockAttempt);

      const attemptResponse = await request(app)
        .get('/api/student/attempts/1');

      expect(attemptResponse.status).toBe(200);
      expect(attemptResponse.body.attempt.status).toBe(STUDENT_ATTEMPT_STATUS.IN_PROGRESS);
      expect(attemptResponse.body.attempt.answeredQuestions).toBe(2);

      // Student can continue answering remaining questions
      const mockResponse = {
        id: 3,
        attemptId: 1,
        questionId: 3,
        answer: 'correct answer',
        isCorrect: true,
        score: 5
      };

      mockStorage.createStudentResponse.mockResolvedValue(mockResponse);

      const continueResponse = await request(app)
        .post('/api/student/responses')
        .send({
          attemptId: 1,
          questionId: 3,
          answer: 'correct answer'
        });

      expect(continueResponse.status).toBe(201);
    });

    test('should enforce time limits and attempt restrictions', async () => {
      const mockStorage = require('../../server/storage').storage;

      // Attempt that has exceeded time limit
      const expiredAttempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS,
        startTime: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        totalQuestions: 10,
        answeredQuestions: 5
      };

      mockStorage.getStudentAttempt.mockResolvedValue(expiredAttempt);

      // Should not allow new responses to expired attempt
      const expiredResponse = await request(app)
        .post('/api/student/responses')
        .send({
          attemptId: 1,
          questionId: 6,
          answer: 'late answer'
        });

      expect(expiredResponse.status).toBe(403);
      expect(expiredResponse.body.message).toBe('Attempt time limit exceeded');
    });
  });

  describe('Student Performance Analytics Workflow', () => {
    test('should provide comprehensive performance analytics', async () => {
      const mockStorage = require('../../server/storage').storage;

      const mockAttempts = [
        {
          id: 1,
          paperId: 1,
          paperTitle: 'Math Test 1',
          status: STUDENT_ATTEMPT_STATUS.COMPLETED,
          score: 85,
          maxScore: 100,
          startTime: '2023-01-01T10:00:00Z'
        },
        {
          id: 2,
          paperId: 2,
          paperTitle: 'Physics Quiz',
          status: STUDENT_ATTEMPT_STATUS.COMPLETED,
          score: 78,
          maxScore: 100,
          startTime: '2023-01-02T14:00:00Z'
        }
      ];

      const mockDetailedAnalytics = {
        totalAttempts: 2,
        completedAttempts: 2,
        averageScore: 81.5,
        subjectPerformance: [
          { subject: 'Mathematics', averageScore: 85, attempts: 1 },
          { subject: 'Physics', averageScore: 78, attempts: 1 }
        ],
        recentAttempts: mockAttempts,
        progressTrend: [
          { date: '2023-01-01', score: 85 },
          { date: '2023-01-02', score: 78 }
        ]
      };

      // Get student attempts history
      mockStorage.listStudentAttempts.mockResolvedValue(mockAttempts);

      const attemptsResponse = await request(app)
        .get('/api/student/attempts');

      expect(attemptsResponse.status).toBe(200);
      expect(attemptsResponse.body.attempts).toHaveLength(2);

      // Get detailed analytics
      mockStorage.getStudentPerformance.mockResolvedValue(mockDetailedAnalytics);

      const analyticsResponse = await request(app)
        .get('/api/student/analytics');

      expect(analyticsResponse.status).toBe(200);
      expect(analyticsResponse.body.analytics.averageScore).toBe(81.5);
      expect(analyticsResponse.body.analytics.subjectPerformance).toHaveLength(2);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    test('should handle concurrent attempt creation gracefully', async () => {
      const mockStorage = require('../../server/storage').storage;

      // First attempt succeeds
      const mockAttempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS
      };

      mockStorage.getQuestionPaper.mockResolvedValue({
        id: 1,
        status: PAPER_STATUS.APPROVED
      });
      mockStorage.listPaperQuestions.mockResolvedValue([{ id: 1 }]);
      mockStorage.createStudentAttempt
        .mockResolvedValueOnce(mockAttempt)
        .mockRejectedValueOnce(new Error('Concurrent attempt detected'));

      // First request succeeds
      const response1 = await request(app)
        .post('/api/student/attempts')
        .send({ paperId: 1 });

      expect(response1.status).toBe(201);

      // Second concurrent request fails
      const response2 = await request(app)
        .post('/api/student/attempts')
        .send({ paperId: 1 });

      expect(response2.status).toBe(500);
    });

    test('should validate student access to institute-specific content', async () => {
      const mockStorage = require('../../server/storage').storage;

      // Paper from different institute
      const crossInstituteResponse = await request(app)
        .get('/api/student/papers/999');

      // Should be filtered out or return 404
      expect([404, 403]).toContain(crossInstituteResponse.status);
    });
  });
});