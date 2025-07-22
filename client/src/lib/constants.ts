export const APP_NAME = "Question Paper Generator";
export const APP_SHORT_NAME = "QPG";

export const USER_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  INSTITUTE_ADMIN: "INSTITUTE_ADMIN",
  FACULTY: "FACULTY",
  REVIEWER: "REVIEWER",
  STUDENT: "STUDENT"
} as const;

export const QUESTION_TYPES = {
  MCQ_SINGLE: "MCQ_SINGLE",
  MCQ_MULTIPLE: "MCQ_MULTIPLE",
  SHORT_ANSWER: "SHORT_ANSWER",
  LONG_ANSWER: "LONG_ANSWER",
  ASSERTION_REASON: "ASSERTION_REASON",
  MATCH_FOLLOWING: "MATCH_FOLLOWING",
  FILL_BLANKS: "FILL_BLANKS"
} as const;

export const QUESTION_TYPE_LABELS = {
  MCQ_SINGLE: "Multiple Choice (Single Correct)",
  MCQ_MULTIPLE: "Multiple Choice (Multiple Correct)",
  SHORT_ANSWER: "Short Answer",
  LONG_ANSWER: "Long Answer",
  ASSERTION_REASON: "Assertion & Reason",
  MATCH_FOLLOWING: "Match the Following",
  FILL_BLANKS: "Fill in the Blanks"
};

export const DIFFICULTY_LEVELS = {
  EASY: "EASY",
  MEDIUM: "MEDIUM",
  HARD: "HARD"
} as const;

export const DIFFICULTY_LABELS = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard"
};

export const PAPER_STATUS = {
  DRAFT: "DRAFT",
  PENDING_REVIEW: "PENDING_REVIEW",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED"
} as const;

export const PAPER_STATUS_LABELS = {
  DRAFT: "Draft",
  PENDING_REVIEW: "Pending Review",
  APPROVED: "Approved",
  REJECTED: "Rejected"
};

export const PAPER_STATUS_COLORS = {
  DRAFT: "blue",
  PENDING_REVIEW: "yellow",
  APPROVED: "green",
  REJECTED: "red"
};

export const NAV_ITEMS = [
  { name: "Dashboard", path: "/", icon: "home", roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY, USER_ROLES.REVIEWER] },
  { name: "Question Bank", path: "/question-bank", icon: "database", roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY, USER_ROLES.REVIEWER] },
  { name: "Paper Generator", path: "/paper-generator", icon: "file-text", roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY] },
  { name: "Templates", path: "/templates", icon: "layout-template", roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY] },
  { name: "Analytics", path: "/analytics", icon: "bar-chart", roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN, USER_ROLES.FACULTY] }
];

export const STUDENT_NAV_ITEMS = [
  { name: "Dashboard", path: "/student/dashboard", icon: "home", roles: [USER_ROLES.STUDENT] },
  { name: "Available Quizzes", path: "/student/papers", icon: "file-text", roles: [USER_ROLES.STUDENT] },
  { name: "My Performance", path: "/student/analytics", icon: "bar-chart", roles: [USER_ROLES.STUDENT] }
];

export const ADMIN_NAV_ITEMS = [
  { name: "User Management", path: "/administration/users", icon: "users", roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN] },
  { name: "Faculty Assignments", path: "/administration/faculty-assignments", icon: "graduation", roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN] },
  { name: "Email Notifications", path: "/administration/email-notifications", icon: "mail", roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN] },
  { name: "Global Email Settings", path: "/administration/global-email-settings", icon: "settings", roles: [USER_ROLES.SUPER_ADMIN] },
  { name: "Institute Email Settings", path: "/administration/institute-email-settings", icon: "mail", roles: [USER_ROLES.INSTITUTE_ADMIN] },
  { name: "Institute Management", path: "/administration/institutes", icon: "building", roles: [USER_ROLES.SUPER_ADMIN] },
  { name: "System Settings", path: "/administration/settings", icon: "settings", roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN] }
];
