import { Pool } from '@neondatabase/serverless';

// Mock database connection for tests
jest.mock('@neondatabase/serverless', () => ({
  Pool: jest.fn().mockImplementation(() => ({
    query: jest.fn(),
    end: jest.fn(),
  })),
  neonConfig: {
    webSocketConstructor: null,
  },
}));

// Mock environment variables
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
process.env.SESSION_SECRET = 'test-session-secret';

// Global test setup
beforeAll(() => {
  // Any global setup needed
});

afterAll(() => {
  // Cleanup after all tests
});

beforeEach(() => {
  // Reset all mocks before each test
  jest.clearAllMocks();
});