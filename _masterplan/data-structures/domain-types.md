# Domain Types & Schemas

Single source of truth. Every entity in the application is defined via Zod in `src/lib/schemas/`.

```typescript
// --- 1. Content Taxonomy & Question Bank ---

export type ExamLevel = "professional" | "subprofessional" | "both";
export type ContentStatus = "draft" | "approved" | "rejected" | "archived";
export type VerificationStatus = "verified" | "mismatch_flagged" | "unverified";
export type Difficulty = "easy" | "medium" | "hard";

export interface Option {
  id: string; // e.g. "opt_1", "opt_2" (Immutable ID, never letter 'A'/'B')
  text: string;
}

export interface Question {
  id: string;
  contentSetId: string;
  subjectId: string;
  topicId: string;
  passageId?: string; // Grouped reading comprehension / clerical passage
  level: ExamLevel;
  text: string;
  options: [Option, Option, Option, Option]; // Exactly 4 options for CSC format
  correctOptionId: string;
  explanation: string;
  trapExplanation?: string; // Explicit breakdown of why distractors are traps
  difficulty: Difficulty;
  sourcePage?: number;
  imageKey?: string;
  status: ContentStatus;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Passage {
  id: string;
  contentSetId: string;
  subjectId: string;
  topicId: string;
  title?: string;
  text: string;
  sourcePage?: number;
  createdAt: string;
}

export interface Lesson {
  id: string;
  contentSetId: string;
  subjectId: string;
  topicId: string;
  title: string;
  body: string; // Markdown with formulas, rules, and examples
  cheatSheet?: string; // Quick formula / mnemonic summary card
  order: number;
  status: ContentStatus;
  sourcePage?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContentSet {
  id: string;
  name: string; // e.g. "CSE 2026 Sample Reviewer"
  examYear: number;
  level: ExamLevel;
  status: "draft" | "active" | "archived";
  sourceFileNames: string[];
  createdAt: string;
  updatedAt: string;
}

// --- 2. User & Authentication ---

export type UserRole = "learner" | "admin";

export interface User {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  preferredLevel: "professional" | "subprofessional";
  targetExamDate?: string; // ISO date string, e.g. "2027-03-15"
  createdAt: string;
  updatedAt: string;
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  preferredLevel: "professional" | "subprofessional";
  displayName: string;
  expiresAt: number; // Unix epoch seconds
}

// --- 3. Examination & Quiz Engine ---

export type QuizType =
  | "diagnostic" // 20 items initial onboarding baseline
  | "sprint" // 15 items quick commute drill
  | "mini_mock" // 50 items (Prof) / 45 items (Sub-Prof) core study exam
  | "full_mock" // 170 items (Prof) / 165 items (Sub-Prof) full simulation
  | "weakness_drill" // 20 items targeting user's lowest accuracy topics
  | "topic_drill" // Focused practice on a selected topic
  | "mistake_review"; // Retrying active items from the Mistake Vault

export interface ShuffledQuestion {
  questionId: string;
  subjectId: string;
  topicId: string;
  passageId?: string;
  text: string;
  options: Option[]; // Shuffled display order
}

export interface SubtestScore {
  subjectId: string;
  subjectName: string;
  totalItems: number;
  correctItems: number;
  percentage: number;
  passed: boolean; // >= 80.00% benchmark
}

export interface ScoreSummary {
  totalItems: number;
  correctItems: number;
  percentage: number;
  passed: boolean; // Overall >= 80.00% CSC passing rule
  timeSpentSeconds: number;
  subtestScores: SubtestScore[];
}

export interface QuizAttempt {
  id: string;
  userId: string;
  quizType: QuizType;
  level: "professional" | "subprofessional";
  timeLimitSeconds: number | null; // null = untimed
  status: "in_progress" | "submitted" | "abandoned";
  startedAt: string;
  submittedAt?: string;
  questions: ShuffledQuestion[]; // Frozen sequence and shuffled choices
  score?: ScoreSummary;
}

export interface AttemptAnswer {
  attemptId: string;
  questionId: string;
  chosenOptionId: string | null;
  isCorrect: boolean;
  timeSpentSeconds: number;
  flaggedForReview: boolean;
  answeredAt: string;
}

// --- 4. User Progress & Mistake Vault ---

export interface TopicStat {
  userId: string;
  topicId: string;
  subjectId: string;
  totalAnswered: number;
  totalCorrect: number;
  accuracyPercentage: number;
  avgTimeSeconds: number;
  lastAttemptedAt: string;
}

export interface MistakeEntry {
  id: string;
  userId: string;
  questionId: string;
  topicId: string;
  subjectId: string;
  failureCount: number;
  consecutiveCorrect: number; // Graduates out of the vault upon reaching 2
  status: "active" | "graduated";
  lastAttemptedAt: string;
}
```

