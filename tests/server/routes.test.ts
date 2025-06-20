import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { registerRoutes } from '../../server/routes';
import { USER_ROLES, PAPER_STATUS } from '../../shared/schema';

// Mock dependencies
jest.mock('../../server/storage');
jest.mock('../../server/auth');
jest.mock('../../server/db');

describe('API Routes Tests', () => {
  let app: express.Application;
  let server: any;

  beforeEach(async () => {
    app = express();
    app.use(express.json());
    
    // Mock authentication middleware
    const mockAuth = require('../../server/auth');
    mockAuth.requireAuth = jest.fn((req, res, next) => {
      req.user = { id: 1, role: USER_ROLES.SUPER_ADMIN, instituteId: 1 };
      next();
    });
    mockAuth.requireRole = jest.fn(() => (req, res, next) => next());
    mockAuth.requireInstituteAccess = jest.fn((req, res, next) => next());
    mockAuth.configureAuth = jest.fn();
    mockAuth.hashPassword = jest.fn().mockResolvedValue('hashedpassword');

    // Mock storage
    const mockStorage = require('../../server/storage');
    mockStorage.storage = {
      createUser: jest.fn(),
      getUser: jest.fn(),
      getUserByUsername: jest.fn(),
      getUserByEmail: jest.fn(),
      updateUser: jest.fn(),
      listUsers: jest.fn(),
      createInstitute: jest.fn(),
      getInstitute: jest.fn(),
      listInstitutes: jest.fn(),
      updateInstitute: jest.fn(),
      createSubject: jest.fn(),
      listSubjects: jest.fn(),
      createQuestion: jest.fn(),
      getQuestion: jest.fn(),
      listQuestions: jest.fn(),
      updateQuestion: jest.fn(),
      createQuestionPaper: jest.fn(),
      getQuestionPaper: jest.fn(),
      listQuestionPapers: jest.fn(),
      updateQuestionPaper: jest.fn(),
      assignSubjectToFaculty: jest.fn(),
      removeFacultySubjectAssignment: jest.fn(),
      getFacultySubjectAssignments: jest.fn(),
      createStudentAttempt: jest.fn(),
      getStudentAttempt: jest.fn(),
      updateStudentAttempt: jest.fn(),
      listStudentAttempts: jest.fn(),
      createStudentResponse: jest.fn(),
      listStudentResponses: jest.fn(),
      logActivity: jest.fn()
    };

    server = await registerRoutes(app);
  });

  afterEach(() => {
    if (server) {
      server.close();
    }
    jest.clearAllMocks();
  });

  describe('Authentication Routes', () => {
    test('POST /api/auth/register should create new user', async () => {
      const newUser = {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        role: USER_ROLES.FACULTY,
        instituteId: 1
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.createUser.mockResolvedValue(newUser);

      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        password: 'password123',
        role: USER_ROLES.FACULTY,
        instituteId: 1
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData);

      expect(response.status).toBe(201);
      expect(response.body.message).toBe('User registered successfully');
      expect(response.body.user).toEqual(expect.objectContaining({
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe'
      }));
    });

    test('POST /api/auth/register should reject invalid data', async () => {
      const invalidData = {
        name: 'John Doe',
        email: 'invalid-email',
        username: 'johndoe'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Invalid user data');
    });

    test('GET /api/auth/user should return current user', async () => {
      const response = await request(app)
        .get('/api/auth/user');

      expect(response.status).toBe(200);
      expect(response.body.user).toEqual(expect.objectContaining({
        id: 1,
        role: USER_ROLES.SUPER_ADMIN
      }));
    });

    test('GET /api/auth/logout should logout user', async () => {
      // Mock req.logout method
      app.use((req, res, next) => {
        req.logout = jest.fn((callback) => callback());
        next();
      });

      const response = await request(app)
        .get('/api/auth/logout');

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Logged out successfully');
    });
  });

  describe('Institute Routes', () => {
    test('GET /api/institutes should return all institutes', async () => {
      const institutes = [
        { id: 1, name: 'University A', code: 'UA' },
        { id: 2, name: 'University B', code: 'UB' }
      ];

      const mockStorage = require('../../server/storage').storage;
      mockStorage.listInstitutes.mockResolvedValue(institutes);

      const response = await request(app)
        .get('/api/institutes');

      expect(response.status).toBe(200);
      expect(response.body.institutes).toEqual(institutes);
    });

    test('POST /api/institutes should create new institute', async () => {
      const newInstitute = {
        id: 1,
        name: 'Test University',
        code: 'TU',
        subdomain: 'testuni',
        contactEmail: 'admin@testuni.edu'
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.createInstitute.mockResolvedValue(newInstitute);

      const instituteData = {
        name: 'Test University',
        code: 'TU',
        subdomain: 'testuni',
        contactEmail: 'admin@testuni.edu'
      };

      const response = await request(app)
        .post('/api/institutes')
        .send(instituteData);

      expect(response.status).toBe(201);
      expect(response.body.message).toBe('Institute created successfully');
      expect(response.body.institute).toEqual(newInstitute);
    });

    test('GET /api/institutes/:id should return specific institute', async () => {
      const institute = {
        id: 1,
        name: 'Test University',
        code: 'TU'
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getInstitute.mockResolvedValue(institute);

      const response = await request(app)
        .get('/api/institutes/1');

      expect(response.status).toBe(200);
      expect(response.body.institute).toEqual(institute);
    });

    test('GET /api/institutes/:id should return 404 for non-existent institute', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.getInstitute.mockResolvedValue(undefined);

      const response = await request(app)
        .get('/api/institutes/999');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Institute not found');
    });
  });

  describe('User Management Routes', () => {
    test('GET /api/users should return list of users', async () => {
      const users = [
        { id: 1, name: 'John Doe', role: USER_ROLES.FACULTY },
        { id: 2, name: 'Jane Smith', role: USER_ROLES.STUDENT }
      ];

      const mockStorage = require('../../server/storage').storage;
      mockStorage.listUsers.mockResolvedValue(users);

      const response = await request(app)
        .get('/api/users');

      expect(response.status).toBe(200);
      expect(response.body.users).toEqual(users);
    });

    test('POST /api/users should create new user', async () => {
      const newUser = {
        id: 1,
        name: 'New User',
        email: 'newuser@example.com',
        username: 'newuser',
        role: USER_ROLES.STUDENT
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.createUser.mockResolvedValue(newUser);

      const userData = {
        name: 'New User',
        email: 'newuser@example.com',
        username: 'newuser',
        password: 'password123',
        role: USER_ROLES.STUDENT,
        instituteId: 1
      };

      const response = await request(app)
        .post('/api/users')
        .send(userData);

      expect(response.status).toBe(201);
      expect(response.body.message).toBe('User created successfully');
    });

    test('PATCH /api/users/:id should update user', async () => {
      const updatedUser = {
        id: 1,
        name: 'Updated Name',
        email: 'updated@example.com',
        role: USER_ROLES.FACULTY
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.updateUser.mockResolvedValue(updatedUser);

      const updateData = {
        name: 'Updated Name',
        email: 'updated@example.com'
      };

      const response = await request(app)
        .patch('/api/users/1')
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('User updated successfully');
      expect(response.body.user).toEqual(updatedUser);
    });
  });

  describe('Subject Management Routes', () => {
    test('GET /api/subjects should return subjects for institute', async () => {
      const subjects = [
        { id: 1, name: 'Mathematics', code: 'MATH101' },
        { id: 2, name: 'Physics', code: 'PHY101' }
      ];

      const mockStorage = require('../../server/storage').storage;
      mockStorage.listSubjects.mockResolvedValue(subjects);

      const response = await request(app)
        .get('/api/subjects?instituteId=1');

      expect(response.status).toBe(200);
      expect(response.body.subjects).toEqual(subjects);
    });

    test('POST /api/subjects should create new subject', async () => {
      const newSubject = {
        id: 1,
        name: 'Chemistry',
        code: 'CHEM101',
        instituteId: 1
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.createSubject.mockResolvedValue(newSubject);

      const subjectData = {
        name: 'Chemistry',
        code: 'CHEM101',
        instituteId: 1
      };

      const response = await request(app)
        .post('/api/subjects')
        .send(subjectData);

      expect(response.status).toBe(201);
      expect(response.body.message).toBe('Subject created successfully');
      expect(response.body.subject).toEqual(newSubject);
    });
  });

  describe('Question Management Routes', () => {
    test('GET /api/questions should return filtered questions', async () => {
      const questions = [
        { id: 1, content: 'What is 2+2?', type: 'MCQ_SINGLE', difficulty: 'EASY' },
        { id: 2, content: 'Explain gravity', type: 'SHORT_ANSWER', difficulty: 'MEDIUM' }
      ];

      const mockStorage = require('../../server/storage').storage;
      mockStorage.listQuestions.mockResolvedValue(questions);

      const response = await request(app)
        .get('/api/questions?instituteId=1&subjectId=1');

      expect(response.status).toBe(200);
      expect(response.body.questions).toEqual(questions);
    });

    test('POST /api/questions should create new question', async () => {
      const newQuestion = {
        id: 1,
        content: 'What is the capital of France?',
        type: 'MCQ_SINGLE',
        difficulty: 'EASY',
        marks: 1,
        options: {
          choices: [
            { id: 'a', text: 'London', isCorrect: false },
            { id: 'b', text: 'Paris', isCorrect: true },
            { id: 'c', text: 'Berlin', isCorrect: false }
          ]
        }
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.createQuestion.mockResolvedValue(newQuestion);

      const questionData = {
        content: 'What is the capital of France?',
        type: 'MCQ_SINGLE',
        difficulty: 'EASY',
        marks: 1,
        instituteId: 1,
        subjectId: 1,
        createdBy: 1,
        options: {
          choices: [
            { id: 'a', text: 'London', isCorrect: false },
            { id: 'b', text: 'Paris', isCorrect: true },
            { id: 'c', text: 'Berlin', isCorrect: false }
          ]
        }
      };

      const response = await request(app)
        .post('/api/questions')
        .send(questionData);

      expect(response.status).toBe(201);
      expect(response.body.message).toBe('Question created successfully');
    });

    test('GET /api/questions/:id should return specific question', async () => {
      const question = {
        id: 1,
        content: 'What is 2+2?',
        type: 'MCQ_SINGLE',
        difficulty: 'EASY'
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getQuestion.mockResolvedValue(question);

      const response = await request(app)
        .get('/api/questions/1');

      expect(response.status).toBe(200);
      expect(response.body.question).toEqual(question);
    });

    test('PATCH /api/questions/:id should update question', async () => {
      const updatedQuestion = {
        id: 1,
        content: 'Updated question content',
        type: 'MCQ_SINGLE',
        difficulty: 'MEDIUM'
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.updateQuestion.mockResolvedValue(updatedQuestion);

      const updateData = {
        content: 'Updated question content',
        difficulty: 'MEDIUM'
      };

      const response = await request(app)
        .patch('/api/questions/1')
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Question updated successfully');
    });
  });

  describe('Question Paper Management Routes', () => {
    test('GET /api/papers should return question papers', async () => {
      const papers = [
        { id: 1, title: 'Math Test 1', status: PAPER_STATUS.DRAFT },
        { id: 2, title: 'Physics Quiz', status: PAPER_STATUS.APPROVED }
      ];

      const mockStorage = require('../../server/storage').storage;
      mockStorage.listQuestionPapers.mockResolvedValue(papers);

      const response = await request(app)
        .get('/api/papers?instituteId=1');

      expect(response.status).toBe(200);
      expect(response.body.papers).toEqual(papers);
    });

    test('POST /api/papers should create new question paper', async () => {
      const newPaper = {
        id: 1,
        title: 'New Test Paper',
        description: 'Test description',
        duration: 60,
        totalMarks: 100,
        status: PAPER_STATUS.DRAFT
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.createQuestionPaper.mockResolvedValue(newPaper);

      const paperData = {
        title: 'New Test Paper',
        description: 'Test description',
        duration: 60,
        totalMarks: 100,
        subjectId: 1,
        instituteId: 1,
        createdBy: 1,
        status: PAPER_STATUS.DRAFT
      };

      const response = await request(app)
        .post('/api/papers')
        .send(paperData);

      expect(response.status).toBe(201);
      expect(response.body.message).toBe('Question paper created successfully');
    });

    test('GET /api/papers/:id should return specific paper', async () => {
      const paper = {
        id: 1,
        title: 'Math Test 1',
        status: PAPER_STATUS.DRAFT
      };

      const mockStorage = require('../../server/storage').storage;
      mockStorage.getQuestionPaper.mockResolvedValue(paper);

      const response = await request(app)
        .get('/api/papers/1');

      expect(response.status).toBe(200);
      expect(response.body.paper).toEqual(paper);
    });
  });

  describe('Error Handling', () => {
    test('should handle database errors gracefully', async () => {
      const mockStorage = require('../../server/storage').storage;
      mockStorage.listInstitutes.mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .get('/api/institutes');

      expect(response.status).toBe(500);
      expect(response.body.message).toBe('Error fetching institutes');
    });

    test('should handle validation errors', async () => {
      const invalidData = {
        name: '', // Empty name should fail validation
        email: 'invalid-email'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Invalid user data');
    });

    test('should handle missing required fields', async () => {
      const incompleteData = {
        name: 'Test Name'
        // Missing required fields
      };

      const response = await request(app)
        .post('/api/institutes')
        .send(incompleteData);

      expect(response.status).toBe(400);
    });
  });
});