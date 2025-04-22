export const APP_NAME = "Question Paper Generator";
export const APP_SHORT_NAME = "QPG";

export const USER_ROLES = {
  SUPER_ADMIN: "super_admin",
  INSTITUTE_ADMIN: "institute_admin",
  FACULTY: "faculty",
  REVIEWER: "reviewer",
  STUDENT: "student"
} as const;

export const QUESTION_TYPES = {
  MCQ_SINGLE: "mcq_single",
  MCQ_MULTIPLE: "mcq_multiple",
  SHORT_ANSWER: "short_answer",
  LONG_ANSWER: "long_answer",
  ASSERTION_REASON: "assertion_reason",
  MATCH_FOLLOWING: "match_following",
  FILL_BLANKS: "fill_blanks"
} as const;

export const QUESTION_TYPE_LABELS = {
  mcq_single: "Multiple Choice (Single Correct)",
  mcq_multiple: "Multiple Choice (Multiple Correct)",
  short_answer: "Short Answer",
  long_answer: "Long Answer",
  assertion_reason: "Assertion & Reason",
  match_following: "Match the Following",
  fill_blanks: "Fill in the Blanks"
};

export const DIFFICULTY_LEVELS = {
  EASY: "easy",
  MEDIUM: "medium",
  HARD: "hard"
} as const;

export const DIFFICULTY_LABELS = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard"
};

export const PAPER_STATUS = {
  DRAFT: "draft",
  PENDING_REVIEW: "pending_review",
  APPROVED: "approved",
  REJECTED: "rejected"
} as const;

export const PAPER_STATUS_LABELS = {
  draft: "Draft",
  pending_review: "Pending Review",
  approved: "Approved",
  rejected: "Rejected"
};

export const PAPER_STATUS_COLORS = {
  draft: "blue",
  pending_review: "yellow",
  approved: "green",
  rejected: "red"
};

export const NAV_ITEMS = [
  { name: "Dashboard", path: "/", icon: "home", roles: Object.values(USER_ROLES) },
  { name: "Question Bank", path: "/question-bank", icon: "database", roles: Object.values(USER_ROLES) },
  { name: "Paper Generator", path: "/paper-generator", icon: "file-text", roles: Object.values(USER_ROLES) },
  { name: "Templates", path: "/templates", icon: "layout-template", roles: Object.values(USER_ROLES) },
  { name: "Analytics", path: "/analytics", icon: "bar-chart", roles: Object.values(USER_ROLES) }
];

export const ADMIN_NAV_ITEMS = [
  { name: "User Management", path: "/administration/users", icon: "users", roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN] },
  { name: "Institute Management", path: "/administration/institutes", icon: "building", roles: [USER_ROLES.SUPER_ADMIN] },
  { name: "System Settings", path: "/administration/settings", icon: "settings", roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN] }
];
