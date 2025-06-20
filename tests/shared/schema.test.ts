import { describe, test, expect } from '@jest/globals';
import { 
  users, 
  institutes, 
  subjects, 
  chapters, 
  topics, 
  questions, 
  questionPapers, 
  paperQuestions,
  paperTemplates,
  activities,
  studentAttempts,
  studentResponses,
  facultySubjectAssignments,
  insertUserSchema,
  insertInstituteSchema,
  insertSubjectSchema,
  insertChapterSchema,
  insertTopicSchema,
  insertQuestionSchema,
  insertQuestionPaperSchema,
  insertPaperQuestionSchema,
  insertPaperTemplateSchema,
  insertActivitySchema,
  insertStudentAttemptSchema,
  insertStudentResponseSchema,
  insertFacultySubjectAssignmentSchema,
  USER_ROLES,
  QUESTION_TYPES,
  DIFFICULTY_LEVELS,
  PAPER_STATUS,
  STUDENT_ATTEMPT_STATUS
} from '../../shared/schema';

describe('Database Schema Tests', () => {
  describe('User Schema', () => {
    test('should validate correct user data', () => {
      const validUser = {
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        password: 'hashedpassword123',
        role: USER_ROLES.FACULTY,
        instituteId: 1
      };

      const result = insertUserSchema.safeParse(validUser);
      expect(result.success).toBe(true);
    });

    test('should reject invalid email format', () => {
      const invalidUser = {
        name: 'John Doe',
        email: 'invalid-email',
        username: 'johndoe',
        password: 'hashedpassword123',
        role: USER_ROLES.FACULTY
      };

      const result = insertUserSchema.safeParse(invalidUser);
      expect(result.success).toBe(false);
    });

    test('should reject invalid role', () => {
      const invalidUser = {
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        password: 'hashedpassword123',
        role: 'INVALID_ROLE'
      };

      const result = insertUserSchema.safeParse(invalidUser);
      expect(result.success).toBe(false);
    });

    test('should require minimum password length', () => {
      const invalidUser = {
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        password: '123',
        role: USER_ROLES.FACULTY
      };

      const result = insertUserSchema.safeParse(invalidUser);
      expect(result.success).toBe(false);
    });
  });

  describe('Institute Schema', () => {
    test('should validate correct institute data', () => {
      const validInstitute = {
        name: 'Test University',
        code: 'TU',
        subdomain: 'testuni',
        contactEmail: 'admin@testuni.edu',
        address: '123 Test Street',
        contactPhone: '+1234567890'
      };

      const result = insertInstituteSchema.safeParse(validInstitute);
      expect(result.success).toBe(true);
    });

    test('should reject missing required fields', () => {
      const invalidInstitute = {
        name: 'Test University'
        // Missing required fields
      };

      const result = insertInstituteSchema.safeParse(invalidInstitute);
      expect(result.success).toBe(false);
    });
  });

  describe('Question Schema', () => {
    test('should validate MCQ question with choices', () => {
      const validQuestion = {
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
          solution: '2 + 2 equals 4'
        }
      };

      const result = insertQuestionSchema.safeParse(validQuestion);
      expect(result.success).toBe(true);
    });

    test('should validate short answer question', () => {
      const validQuestion = {
        content: 'Explain photosynthesis.',
        type: QUESTION_TYPES.SHORT_ANSWER,
        difficulty: DIFFICULTY_LEVELS.MEDIUM,
        marks: 5,
        instituteId: 1,
        subjectId: 1,
        createdBy: 1,
        options: {
          correctAnswers: ['Photosynthesis is the process...'],
          solution: 'Sample answer explanation'
        }
      };

      const result = insertQuestionSchema.safeParse(validQuestion);
      expect(result.success).toBe(true);
    });

    test('should reject invalid question type', () => {
      const invalidQuestion = {
        content: 'Test question',
        type: 'INVALID_TYPE',
        difficulty: DIFFICULTY_LEVELS.EASY,
        marks: 1,
        instituteId: 1,
        subjectId: 1,
        createdBy: 1,
        options: {}
      };

      const result = insertQuestionSchema.safeParse(invalidQuestion);
      expect(result.success).toBe(false);
    });
  });

  describe('Question Paper Schema', () => {
    test('should validate correct question paper data', () => {
      const validPaper = {
        title: 'Mathematics Test 1',
        description: 'Basic mathematics test',
        instructions: 'Answer all questions',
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

      const result = insertQuestionPaperSchema.safeParse(validPaper);
      expect(result.success).toBe(true);
    });

    test('should reject negative duration', () => {
      const invalidPaper = {
        title: 'Test Paper',
        duration: -30,
        totalMarks: 100,
        subjectId: 1,
        instituteId: 1,
        createdBy: 1,
        status: PAPER_STATUS.DRAFT
      };

      const result = insertQuestionPaperSchema.safeParse(invalidPaper);
      expect(result.success).toBe(false);
    });
  });

  describe('Student Attempt Schema', () => {
    test('should validate correct student attempt data', () => {
      const validAttempt = {
        studentId: 1,
        paperId: 1,
        instituteId: 1,
        status: STUDENT_ATTEMPT_STATUS.IN_PROGRESS,
        totalQuestions: 10,
        answeredQuestions: 5,
        score: 0,
        maxScore: 100
      };

      const result = insertStudentAttemptSchema.safeParse(validAttempt);
      expect(result.success).toBe(true);
    });

    test('should reject invalid status', () => {
      const invalidAttempt = {
        studentId: 1,
        paperId: 1,
        instituteId: 1,
        status: 'INVALID_STATUS',
        totalQuestions: 10
      };

      const result = insertStudentAttemptSchema.safeParse(invalidAttempt);
      expect(result.success).toBe(false);
    });
  });

  describe('Faculty Subject Assignment Schema', () => {
    test('should validate correct assignment data', () => {
      const validAssignment = {
        userId: 1,
        subjectId: 1,
        instituteId: 1,
        createdBy: 2
      };

      const result = insertFacultySubjectAssignmentSchema.safeParse(validAssignment);
      expect(result.success).toBe(true);
    });

    test('should reject missing required fields', () => {
      const invalidAssignment = {
        userId: 1
        // Missing required fields
      };

      const result = insertFacultySubjectAssignmentSchema.safeParse(invalidAssignment);
      expect(result.success).toBe(false);
    });
  });

  describe('Constants Validation', () => {
    test('should have all required user roles', () => {
      expect(USER_ROLES).toHaveProperty('SUPER_ADMIN');
      expect(USER_ROLES).toHaveProperty('INSTITUTE_ADMIN');
      expect(USER_ROLES).toHaveProperty('FACULTY');
      expect(USER_ROLES).toHaveProperty('REVIEWER');
      expect(USER_ROLES).toHaveProperty('STUDENT');
    });

    test('should have all required question types', () => {
      expect(QUESTION_TYPES).toHaveProperty('MCQ_SINGLE');
      expect(QUESTION_TYPES).toHaveProperty('MCQ_MULTIPLE');
      expect(QUESTION_TYPES).toHaveProperty('SHORT_ANSWER');
      expect(QUESTION_TYPES).toHaveProperty('LONG_ANSWER');
      expect(QUESTION_TYPES).toHaveProperty('ASSERTION_REASON');
      expect(QUESTION_TYPES).toHaveProperty('MATCH_FOLLOWING');
      expect(QUESTION_TYPES).toHaveProperty('FILL_BLANKS');
    });

    test('should have all required difficulty levels', () => {
      expect(DIFFICULTY_LEVELS).toHaveProperty('EASY');
      expect(DIFFICULTY_LEVELS).toHaveProperty('MEDIUM');
      expect(DIFFICULTY_LEVELS).toHaveProperty('HARD');
    });

    test('should have all required paper statuses', () => {
      expect(PAPER_STATUS).toHaveProperty('DRAFT');
      expect(PAPER_STATUS).toHaveProperty('PENDING_REVIEW');
      expect(PAPER_STATUS).toHaveProperty('APPROVED');
      expect(PAPER_STATUS).toHaveProperty('REJECTED');
    });
  });
});