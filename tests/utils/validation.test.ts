import { describe, test, expect } from '@jest/globals';
import { z } from 'zod';
import { 
  insertUserSchema,
  insertInstituteSchema,
  insertQuestionSchema,
  insertQuestionPaperSchema,
  insertStudentAttemptSchema,
  USER_ROLES,
  QUESTION_TYPES,
  DIFFICULTY_LEVELS,
  PAPER_STATUS
} from '../../shared/schema';

describe('Schema Validation Tests', () => {
  describe('User Schema Validation', () => {
    test('should validate valid user data', () => {
      const validUser = {
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        password: 'password123',
        role: USER_ROLES.FACULTY,
        instituteId: 1
      };

      expect(() => insertUserSchema.parse(validUser)).not.toThrow();
    });

    test('should reject invalid email formats', () => {
      const invalidEmails = [
        'invalid-email',
        '@example.com',
        'user@',
        'user..name@example.com',
        'user@.com'
      ];

      invalidEmails.forEach(email => {
        const user = {
          name: 'John Doe',
          email,
          username: 'johndoe',
          password: 'password123',
          role: USER_ROLES.FACULTY
        };

        expect(() => insertUserSchema.parse(user)).toThrow();
      });
    });

    test('should reject short passwords', () => {
      const shortPasswords = ['123', 'ab', '', 'short'];

      shortPasswords.forEach(password => {
        const user = {
          name: 'John Doe',
          email: 'john@example.com',
          username: 'johndoe',
          password,
          role: USER_ROLES.FACULTY
        };

        expect(() => insertUserSchema.parse(user)).toThrow();
      });
    });

    test('should reject invalid roles', () => {
      const invalidRoles = ['INVALID_ROLE', 'admin', 'teacher', ''];

      invalidRoles.forEach(role => {
        const user = {
          name: 'John Doe',
          email: 'john@example.com',
          username: 'johndoe',
          password: 'password123',
          role
        };

        expect(() => insertUserSchema.parse(user)).toThrow();
      });
    });

    test('should validate username constraints', () => {
      const invalidUsernames = ['', 'ab', 'a'.repeat(51)];

      invalidUsernames.forEach(username => {
        const user = {
          name: 'John Doe',
          email: 'john@example.com',
          username,
          password: 'password123',
          role: USER_ROLES.FACULTY
        };

        expect(() => insertUserSchema.parse(user)).toThrow();
      });
    });
  });

  describe('Institute Schema Validation', () => {
    test('should validate valid institute data', () => {
      const validInstitute = {
        name: 'Test University',
        code: 'TU',
        subdomain: 'testuni',
        contactEmail: 'admin@testuni.edu'
      };

      expect(() => insertInstituteSchema.parse(validInstitute)).not.toThrow();
    });

    test('should reject invalid subdomains', () => {
      const invalidSubdomains = [
        '',
        'a',
        'ab',
        'a'.repeat(51),
        'test-domain',
        'Test_Domain',
        '123domain',
        'domain@'
      ];

      invalidSubdomains.forEach(subdomain => {
        const institute = {
          name: 'Test University',
          code: 'TU',
          subdomain,
          contactEmail: 'admin@testuni.edu'
        };

        expect(() => insertInstituteSchema.parse(institute)).toThrow();
      });
    });

    test('should validate institute code constraints', () => {
      const invalidCodes = ['', 'A', 'A'.repeat(11)];

      invalidCodes.forEach(code => {
        const institute = {
          name: 'Test University',
          code,
          subdomain: 'testuni',
          contactEmail: 'admin@testuni.edu'
        };

        expect(() => insertInstituteSchema.parse(institute)).toThrow();
      });
    });
  });

  describe('Question Schema Validation', () => {
    test('should validate MCQ question with proper options', () => {
      const validMCQ = {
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
            { id: 'b', text: '4', isCorrect: true },
            { id: 'c', text: '5', isCorrect: false }
          ],
          correctAnswers: ['b'],
          solution: 'Basic arithmetic: 2 + 2 = 4'
        }
      };

      expect(() => insertQuestionSchema.parse(validMCQ)).not.toThrow();
    });

    test('should validate short answer question', () => {
      const validShortAnswer = {
        content: 'Explain photosynthesis briefly.',
        type: QUESTION_TYPES.SHORT_ANSWER,
        difficulty: DIFFICULTY_LEVELS.MEDIUM,
        marks: 5,
        instituteId: 1,
        subjectId: 1,
        createdBy: 1,
        options: {
          correctAnswers: ['Process by which plants make food using sunlight'],
          solution: 'Photosynthesis converts light energy into chemical energy'
        }
      };

      expect(() => insertQuestionSchema.parse(validShortAnswer)).not.toThrow();
    });

    test('should reject invalid question types', () => {
      const invalidTypes = ['INVALID_TYPE', 'multiple_choice', 'essay', ''];

      invalidTypes.forEach(type => {
        const question = {
          content: 'Test question',
          type,
          difficulty: DIFFICULTY_LEVELS.EASY,
          marks: 1,
          instituteId: 1,
          subjectId: 1,
          createdBy: 1,
          options: {}
        };

        expect(() => insertQuestionSchema.parse(question)).toThrow();
      });
    });

    test('should reject invalid difficulty levels', () => {
      const invalidDifficulties = ['INVALID', 'simple', 'difficult', ''];

      invalidDifficulties.forEach(difficulty => {
        const question = {
          content: 'Test question',
          type: QUESTION_TYPES.MCQ_SINGLE,
          difficulty,
          marks: 1,
          instituteId: 1,
          subjectId: 1,
          createdBy: 1,
          options: {}
        };

        expect(() => insertQuestionSchema.parse(question)).toThrow();
      });
    });

    test('should validate marks constraints', () => {
      const invalidMarks = [-1, 0, 101, 1.5];

      invalidMarks.forEach(marks => {
        const question = {
          content: 'Test question',
          type: QUESTION_TYPES.MCQ_SINGLE,
          difficulty: DIFFICULTY_LEVELS.EASY,
          marks,
          instituteId: 1,
          subjectId: 1,
          createdBy: 1,
          options: {}
        };

        expect(() => insertQuestionSchema.parse(question)).toThrow();
      });
    });
  });

  describe('Question Paper Schema Validation', () => {
    test('should validate valid question paper', () => {
      const validPaper = {
        title: 'Mathematics Test 1',
        description: 'Basic mathematics test',
        instructions: 'Answer all questions carefully',
        duration: 60,
        totalMarks: 100,
        subjectId: 1,
        instituteId: 1,
        createdBy: 1,
        status: PAPER_STATUS.DRAFT,
        settings: {
          shuffleQuestions: true,
          showResults: false,
          allowReview: true
        }
      };

      expect(() => insertQuestionPaperSchema.parse(validPaper)).not.toThrow();
    });

    test('should reject invalid duration values', () => {
      const invalidDurations = [-1, 0, 601, 1.5];

      invalidDurations.forEach(duration => {
        const paper = {
          title: 'Test Paper',
          duration,
          totalMarks: 100,
          subjectId: 1,
          instituteId: 1,
          createdBy: 1,
          status: PAPER_STATUS.DRAFT
        };

        expect(() => insertQuestionPaperSchema.parse(paper)).toThrow();
      });
    });

    test('should reject invalid total marks', () => {
      const invalidMarks = [-1, 0, 1001];

      invalidMarks.forEach(totalMarks => {
        const paper = {
          title: 'Test Paper',
          duration: 60,
          totalMarks,
          subjectId: 1,
          instituteId: 1,
          createdBy: 1,
          status: PAPER_STATUS.DRAFT
        };

        expect(() => insertQuestionPaperSchema.parse(paper)).toThrow();
      });
    });

    test('should reject invalid paper status', () => {
      const invalidStatuses = ['INVALID', 'published', 'completed', ''];

      invalidStatuses.forEach(status => {
        const paper = {
          title: 'Test Paper',
          duration: 60,
          totalMarks: 100,
          subjectId: 1,
          instituteId: 1,
          createdBy: 1,
          status
        };

        expect(() => insertQuestionPaperSchema.parse(paper)).toThrow();
      });
    });
  });

  describe('Student Attempt Schema Validation', () => {
    test('should validate valid student attempt', () => {
      const validAttempt = {
        studentId: 1,
        paperId: 1,
        instituteId: 1,
        status: 'IN_PROGRESS',
        totalQuestions: 10,
        answeredQuestions: 5,
        score: 0,
        maxScore: 100
      };

      expect(() => insertStudentAttemptSchema.parse(validAttempt)).not.toThrow();
    });

    test('should reject invalid question counts', () => {
      const invalidCounts = [
        { totalQuestions: -1, answeredQuestions: 0 },
        { totalQuestions: 0, answeredQuestions: 0 },
        { totalQuestions: 10, answeredQuestions: -1 },
        { totalQuestions: 10, answeredQuestions: 15 }
      ];

      invalidCounts.forEach(({ totalQuestions, answeredQuestions }) => {
        const attempt = {
          studentId: 1,
          paperId: 1,
          instituteId: 1,
          status: 'IN_PROGRESS',
          totalQuestions,
          answeredQuestions,
          score: 0,
          maxScore: 100
        };

        expect(() => insertStudentAttemptSchema.parse(attempt)).toThrow();
      });
    });

    test('should reject invalid scores', () => {
      const invalidScores = [
        { score: -1, maxScore: 100 },
        { score: 101, maxScore: 100 },
        { score: 50, maxScore: -1 },
        { score: 50, maxScore: 0 }
      ];

      invalidScores.forEach(({ score, maxScore }) => {
        const attempt = {
          studentId: 1,
          paperId: 1,
          instituteId: 1,
          status: 'IN_PROGRESS',
          totalQuestions: 10,
          answeredQuestions: 5,
          score,
          maxScore
        };

        expect(() => insertStudentAttemptSchema.parse(attempt)).toThrow();
      });
    });
  });

  describe('Complex Validation Scenarios', () => {
    test('should handle nested object validation', () => {
      const questionWithComplexOptions = {
        content: 'Match the following items',
        type: QUESTION_TYPES.MATCH_FOLLOWING,
        difficulty: DIFFICULTY_LEVELS.MEDIUM,
        marks: 5,
        instituteId: 1,
        subjectId: 1,
        createdBy: 1,
        options: {
          matchItems: [
            { id: 'a1', leftText: 'Apple', rightText: 'Fruit' },
            { id: 'a2', leftText: 'Carrot', rightText: 'Vegetable' }
          ],
          correctAnswers: ['a1-Fruit', 'a2-Vegetable'],
          solution: 'Match based on category'
        }
      };

      expect(() => insertQuestionSchema.parse(questionWithComplexOptions)).not.toThrow();
    });

    test('should validate optional fields correctly', () => {
      const minimalUser = {
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        password: 'password123',
        role: USER_ROLES.STUDENT
        // No instituteId (optional)
      };

      expect(() => insertUserSchema.parse(minimalUser)).not.toThrow();
    });

    test('should handle edge cases in string lengths', () => {
      const edgeCases = [
        {
          name: 'A'.repeat(100), // Max length
          email: 'user@example.com',
          username: 'user' + 'a'.repeat(46), // Max username length
          password: 'password123',
          role: USER_ROLES.FACULTY
        }
      ];

      edgeCases.forEach(user => {
        expect(() => insertUserSchema.parse(user)).not.toThrow();
      });
    });
  });
});