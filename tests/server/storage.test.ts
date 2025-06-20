import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import { DatabaseStorage } from '../../server/storage';
import { USER_ROLES, QUESTION_TYPES, DIFFICULTY_LEVELS, PAPER_STATUS } from '../../shared/schema';

// Mock the database module
jest.mock('../../server/db', () => ({
  db: {
    select: jest.fn(),
    insert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  pool: {
    query: jest.fn(),
  }
}));

describe('DatabaseStorage Tests', () => {
  let storage: DatabaseStorage;
  let mockDb: any;

  beforeEach(() => {
    storage = new DatabaseStorage();
    mockDb = require('../../server/db').db;
    
    // Reset all mocks
    jest.clearAllMocks();
    
    // Setup default mock chain
    mockDb.select.mockReturnValue({
      from: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnValue([]),
        leftJoin: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue([])
        })
      })
    });
    
    mockDb.insert.mockReturnValue({
      values: jest.fn().mockReturnValue({
        returning: jest.fn().mockReturnValue([])
      })
    });
    
    mockDb.update.mockReturnValue({
      set: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnValue({
          returning: jest.fn().mockReturnValue([])
        })
      })
    });
    
    mockDb.delete.mockReturnValue({
      where: jest.fn().mockReturnValue([])
    });
  });

  describe('User Management', () => {
    test('should create a user successfully', async () => {
      const newUser = {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        password: 'hashedpassword',
        role: USER_ROLES.FACULTY,
        instituteId: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastLoginAt: null
      };

      mockDb.insert().values().returning.mockReturnValue([newUser]);

      const result = await storage.createUser({
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        password: 'hashedpassword',
        role: USER_ROLES.FACULTY,
        instituteId: 1
      });

      expect(result).toEqual(newUser);
      expect(mockDb.insert).toHaveBeenCalled();
    });

    test('should get user by id', async () => {
      const user = {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        role: USER_ROLES.FACULTY
      };

      mockDb.select().from().where.mockReturnValue([user]);

      const result = await storage.getUser(1);

      expect(result).toEqual(user);
      expect(mockDb.select).toHaveBeenCalled();
    });

    test('should get user by username', async () => {
      const user = {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        role: USER_ROLES.FACULTY
      };

      mockDb.select().from().where.mockReturnValue([user]);

      const result = await storage.getUserByUsername('johndoe');

      expect(result).toEqual(user);
    });

    test('should get user by email', async () => {
      const user = {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        role: USER_ROLES.FACULTY
      };

      mockDb.select().from().where.mockReturnValue([user]);

      const result = await storage.getUserByEmail('john@example.com');

      expect(result).toEqual(user);
    });

    test('should update user', async () => {
      const updatedUser = {
        id: 1,
        name: 'John Smith',
        email: 'john.smith@example.com',
        username: 'johnsmith',
        role: USER_ROLES.FACULTY
      };

      mockDb.update().set().where().returning.mockReturnValue([updatedUser]);

      const result = await storage.updateUser(1, { name: 'John Smith' });

      expect(result).toEqual(updatedUser);
      expect(mockDb.update).toHaveBeenCalled();
    });

    test('should list users', async () => {
      const users = [
        { id: 1, name: 'John Doe', role: USER_ROLES.FACULTY },
        { id: 2, name: 'Jane Smith', role: USER_ROLES.STUDENT }
      ];

      mockDb.select().from().where.mockReturnValue(users);

      const result = await storage.listUsers(1);

      expect(result).toEqual(users);
      expect(mockDb.select).toHaveBeenCalled();
    });
  });

  describe('Institute Management', () => {
    test('should create an institute', async () => {
      const newInstitute = {
        id: 1,
        name: 'Test University',
        code: 'TU',
        subdomain: 'testuni',
        contactEmail: 'admin@testuni.edu',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockDb.insert().values().returning.mockReturnValue([newInstitute]);

      const result = await storage.createInstitute({
        name: 'Test University',
        code: 'TU',
        subdomain: 'testuni',
        contactEmail: 'admin@testuni.edu'
      });

      expect(result).toEqual(newInstitute);
    });

    test('should get institute by id', async () => {
      const institute = {
        id: 1,
        name: 'Test University',
        code: 'TU',
        subdomain: 'testuni'
      };

      mockDb.select().from().where.mockReturnValue([institute]);

      const result = await storage.getInstitute(1);

      expect(result).toEqual(institute);
    });

    test('should get institute by subdomain', async () => {
      const institute = {
        id: 1,
        name: 'Test University',
        subdomain: 'testuni'
      };

      mockDb.select().from().where.mockReturnValue([institute]);

      const result = await storage.getInstituteBySubdomain('testuni');

      expect(result).toEqual(institute);
    });
  });

  describe('Subject Management', () => {
    test('should create a subject', async () => {
      const newSubject = {
        id: 1,
        name: 'Mathematics',
        code: 'MATH101',
        instituteId: 1,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockDb.insert().values().returning.mockReturnValue([newSubject]);

      const result = await storage.createSubject({
        name: 'Mathematics',
        code: 'MATH101',
        instituteId: 1
      });

      expect(result).toEqual(newSubject);
    });

    test('should list subjects by institute', async () => {
      const subjects = [
        { id: 1, name: 'Mathematics', code: 'MATH101' },
        { id: 2, name: 'Physics', code: 'PHY101' }
      ];

      mockDb.select().from().where.mockReturnValue(subjects);

      const result = await storage.listSubjects(1);

      expect(result).toEqual(subjects);
    });
  });

  describe('Question Management', () => {
    test('should create a question', async () => {
      const newQuestion = {
        id: 1,
        content: 'What is 2 + 2?',
        type: QUESTION_TYPES.MCQ_SINGLE,
        difficulty: DIFFICULTY_LEVELS.EASY,
        marks: 1,
        instituteId: 1,
        subjectId: 1,
        createdBy: 1,
        options: {
          choices: [
            { id: 'a', text: '3', isCorrect: false },
            { id: 'b', text: '4', isCorrect: true }
          ]
        },
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockDb.insert().values().returning.mockReturnValue([newQuestion]);

      const result = await storage.createQuestion({
        content: 'What is 2 + 2?',
        type: QUESTION_TYPES.MCQ_SINGLE,
        difficulty: DIFFICULTY_LEVELS.EASY,
        marks: 1,
        instituteId: 1,
        subjectId: 1,
        createdBy: 1,
        options: {
          choices: [
            { id: 'a', text: '3', isCorrect: false },
            { id: 'b', text: '4', isCorrect: true }
          ]
        }
      });

      expect(result).toEqual(newQuestion);
    });

    test('should get question by id', async () => {
      const question = {
        id: 1,
        content: 'What is 2 + 2?',
        type: QUESTION_TYPES.MCQ_SINGLE,
        difficulty: DIFFICULTY_LEVELS.EASY
      };

      mockDb.select().from().where.mockReturnValue([question]);

      const result = await storage.getQuestion(1);

      expect(result).toEqual(question);
    });

    test('should update question', async () => {
      const updatedQuestion = {
        id: 1,
        content: 'What is 3 + 3?',
        type: QUESTION_TYPES.MCQ_SINGLE,
        difficulty: DIFFICULTY_LEVELS.MEDIUM
      };

      mockDb.update().set().where().returning.mockReturnValue([updatedQuestion]);

      const result = await storage.updateQuestion(1, { content: 'What is 3 + 3?' });

      expect(result).toEqual(updatedQuestion);
    });

    test('should list questions with filters', async () => {
      const questions = [
        { id: 1, content: 'Question 1', type: QUESTION_TYPES.MCQ_SINGLE },
        { id: 2, content: 'Question 2', type: QUESTION_TYPES.SHORT_ANSWER }
      ];

      mockDb.select().from().where.mockReturnValue(questions);

      const result = await storage.listQuestions({
        instituteId: 1,
        subjectId: 1,
        difficulty: DIFFICULTY_LEVELS.EASY
      });

      expect(result).toEqual(questions);
    });
  });

  describe('Question Paper Management', () => {
    test('should create a question paper', async () => {
      const newPaper = {
        id: 1,
        title: 'Math Test 1',
        description: 'Basic math test',
        duration: 60,
        totalMarks: 100,
        subjectId: 1,
        instituteId: 1,
        createdBy: 1,
        status: PAPER_STATUS.DRAFT,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockDb.insert().values().returning.mockReturnValue([newPaper]);

      const result = await storage.createQuestionPaper({
        title: 'Math Test 1',
        description: 'Basic math test',
        duration: 60,
        totalMarks: 100,
        subjectId: 1,
        instituteId: 1,
        createdBy: 1,
        status: PAPER_STATUS.DRAFT
      });

      expect(result).toEqual(newPaper);
    });

    test('should get question paper by id', async () => {
      const paper = {
        id: 1,
        title: 'Math Test 1',
        status: PAPER_STATUS.DRAFT
      };

      mockDb.select().from().where.mockReturnValue([paper]);

      const result = await storage.getQuestionPaper(1);

      expect(result).toEqual(paper);
    });

    test('should update question paper', async () => {
      const updatedPaper = {
        id: 1,
        title: 'Math Test 1 - Updated',
        status: PAPER_STATUS.APPROVED
      };

      mockDb.update().set().where().returning.mockReturnValue([updatedPaper]);

      const result = await storage.updateQuestionPaper(1, { 
        title: 'Math Test 1 - Updated',
        status: PAPER_STATUS.APPROVED 
      });

      expect(result).toEqual(updatedPaper);
    });
  });

  describe('Faculty Subject Assignment Management', () => {
    test('should assign subject to faculty', async () => {
      const newAssignment = {
        id: 1,
        userId: 1,
        subjectId: 1,
        instituteId: 1,
        createdBy: 2,
        createdAt: new Date()
      };

      mockDb.insert().values().returning.mockReturnValue([newAssignment]);

      const result = await storage.assignSubjectToFaculty({
        userId: 1,
        subjectId: 1,
        instituteId: 1,
        createdBy: 2
      });

      expect(result).toEqual(newAssignment);
    });

    test('should remove faculty subject assignment', async () => {
      mockDb.delete().where.mockReturnValue([]);

      await storage.removeFacultySubjectAssignment(1);

      expect(mockDb.delete).toHaveBeenCalled();
    });

    test('should get faculty subject assignments', async () => {
      const assignments = [
        { id: 1, userId: 1, subjectId: 1, instituteId: 1 },
        { id: 2, userId: 1, subjectId: 2, instituteId: 1 }
      ];

      mockDb.select().from().where.mockReturnValue(assignments);

      const result = await storage.getFacultySubjectAssignments(1);

      expect(result).toEqual(assignments);
    });

    test('should get subject faculty assignments', async () => {
      const assignments = [
        { id: 1, userId: 1, subjectId: 1, instituteId: 1 },
        { id: 2, userId: 2, subjectId: 1, instituteId: 1 }
      ];

      mockDb.select().from().where.mockReturnValue(assignments);

      const result = await storage.getSubjectFacultyAssignments(1);

      expect(result).toEqual(assignments);
    });
  });

  describe('Student Attempt Management', () => {
    test('should create student attempt', async () => {
      const newAttempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        instituteId: 1,
        status: 'IN_PROGRESS',
        totalQuestions: 10,
        answeredQuestions: 0,
        score: 0,
        maxScore: 100,
        startTime: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockDb.insert().values().returning.mockReturnValue([newAttempt]);

      const result = await storage.createStudentAttempt({
        studentId: 1,
        paperId: 1,
        instituteId: 1,
        status: 'IN_PROGRESS',
        totalQuestions: 10,
        answeredQuestions: 0,
        score: 0,
        maxScore: 100
      });

      expect(result).toEqual(newAttempt);
    });

    test('should get student attempt by id', async () => {
      const attempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        status: 'IN_PROGRESS'
      };

      mockDb.select().from().where.mockReturnValue([attempt]);

      const result = await storage.getStudentAttempt(1);

      expect(result).toEqual(attempt);
    });

    test('should update student attempt', async () => {
      const updatedAttempt = {
        id: 1,
        studentId: 1,
        paperId: 1,
        status: 'COMPLETED',
        score: 85
      };

      mockDb.update().set().where().returning.mockReturnValue([updatedAttempt]);

      const result = await storage.updateStudentAttempt(1, { 
        status: 'COMPLETED',
        score: 85 
      });

      expect(result).toEqual(updatedAttempt);
    });
  });

  describe('Error Handling', () => {
    test('should handle database errors gracefully', async () => {
      mockDb.select.mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      await expect(storage.getUser(1)).rejects.toThrow('Database connection failed');
    });

    test('should return undefined for non-existent records', async () => {
      mockDb.select().from().where.mockReturnValue([]);

      const result = await storage.getUser(999);

      expect(result).toBeUndefined();
    });
  });
});