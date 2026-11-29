import { z } from "zod";

// ============================================================================
// 1. Enums (Revision Brief 01 — Section 12)
// ============================================================================

export const CategorySchema = z.enum([
  "verbal",
  "analytical",
  "numerical",
  "general_info",
  "clerical",
]);
export type Category = z.infer<typeof CategorySchema>;

export const TrackSchema = z.enum(["professional", "subprofessional"]);
export type Track = z.infer<typeof TrackSchema>;

export const QuestionStatusSchema = z.enum(["live", "held", "retired"]);
export type QuestionStatus = z.infer<typeof QuestionStatusSchema>;

export const DifficultySchema = z.enum(["easy", "medium", "hard"]);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const ExamModeSchema = z.enum(["quickie", "standard", "vault_recovery"]);
export type ExamMode = z.infer<typeof ExamModeSchema>;

export const AttemptStatusSchema = z.enum(["in_progress", "submitted", "timed_out"]);
export type AttemptStatus = z.infer<typeof AttemptStatusSchema>;

export const FileStatusSchema = z.enum(["uploaded", "reading", "ready", "failed"]);
export type FileStatus = z.infer<typeof FileStatusSchema>;

export const FeedKindSchema = z.enum([
  "quick_fact",
  "mini_quiz",
  "worked_example",
  "word_of_the_day",
  "memory_trick",
]);
export type FeedKind = z.infer<typeof FeedKindSchema>;

export const FeedStateSchema = z.enum(["seen", "saved", "again"]);
export type FeedState = z.infer<typeof FeedStateSchema>;

export const GenerationKindSchema = z.enum(["question", "flashcard", "feed_card"]);
export type GenerationKind = z.infer<typeof GenerationKindSchema>;

export const JobStatusSchema = z.enum(["queued", "running", "done", "failed"]);
export type JobStatus = z.infer<typeof JobStatusSchema>;

// ============================================================================
// 2. Shared Building Blocks
// ============================================================================

export const QuestionOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});
export type QuestionOption = z.infer<typeof QuestionOptionSchema>;

export const FourOptionsSchema = z.tuple([
  QuestionOptionSchema,
  QuestionOptionSchema,
  QuestionOptionSchema,
  QuestionOptionSchema,
]);
export type FourOptions = z.infer<typeof FourOptionsSchema>;

export const MiniQuizPayloadSchema = z.object({
  stem: z.string().min(1),
  options: z.array(QuestionOptionSchema).min(2).max(4),
  correctOptionId: z.string().min(1),
  explanation: z.string().min(1),
});
export type MiniQuizPayload = z.infer<typeof MiniQuizPayloadSchema>;

// ============================================================================
// 3. Section 12 Table Schemas (13 Tables)
// ============================================================================

/** Table 1: cse-users (PK: userId = Cognito sub). Role is NEVER stored here. */
export const CseUserSchema = z
  .object({
    userId: z.string().min(1),
    displayName: z.string().min(1),
    track: TrackSchema.default("professional"),
    dailyGoal: z.number().int().min(1).max(100).default(15),
    streakDays: z.number().int().min(0).default(0),
    lastActiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    createdAt: z.string().datetime(),
  })
  .strict();
export type CseUser = z.infer<typeof CseUserSchema>;

/** Table 2: cse-resources (PK: resourceId) */
export const CseResourceSchema = z.object({
  resourceId: z.string().min(1),
  title: z.string().min(1),
  fileName: z.string().min(1),
  s3Key: z.string().min(1),
  category: CategorySchema.nullable().default(null), // null = Let AI decide
  status: FileStatusSchema,
  errorMessage: z.string().optional(),
  pageCount: z.number().int().min(0).optional(),
  uploadedBy: z.string().min(1),
  createdAt: z.string().datetime(),
});
export type CseResource = z.infer<typeof CseResourceSchema>;

/** Table 3: cse-chunks (PK: resourceId, SK: chunkIndex) */
export const CseChunkSchema = z.object({
  resourceId: z.string().min(1),
  chunkIndex: z.number().int().min(0),
  text: z.string().min(1),
  category: CategorySchema,
  topic: z.string().min(1),
  tokenCount: z.number().int().min(0),
});
export type CseChunk = z.infer<typeof CseChunkSchema>;

/** Table 4: cse-questions (PK: questionId) */
export const CseQuestionSchema = z
  .object({
    questionId: z.string().min(1),
    category: CategorySchema,
    topic: z.string().min(1),
    track: TrackSchema.default("professional"),
    stem: z.string().min(1),
    passageId: z.string().optional(),
    options: FourOptionsSchema,
    correctOptionId: z.string().min(1),
    explanation: z.string().min(1),
    difficulty: DifficultySchema,
    angle: z.string().min(1),
    sourceChunkId: z.string().min(1),
    resourceId: z.string().min(1),
    textHash: z.string().min(1),
    status: QuestionStatusSchema,
    reportCount: z.number().int().min(0).default(0),
    createdAt: z.string().datetime(),
  })
  .refine(
    (q) => q.options.some((opt) => opt.id === q.correctOptionId),
    {
      message: "correctOptionId must match one of the 4 option ids",
      path: ["correctOptionId"],
    }
  );
export type CseQuestion = z.infer<typeof CseQuestionSchema>;

/** Table 5: cse-passages (PK: passageId) */
export const CsePassageSchema = z.object({
  passageId: z.string().min(1),
  text: z.string().min(1),
  category: CategorySchema,
  topic: z.string().min(1),
  sourceChunkId: z.string().min(1),
});
export type CsePassage = z.infer<typeof CsePassageSchema>;

/** Table 6: cse-flashcards (PK: cardId) */
export const CseFlashcardSchema = z.object({
  cardId: z.string().min(1),
  category: CategorySchema,
  topic: z.string().min(1),
  front: z.string().min(1),
  back: z.string().min(1),
  sourceChunkId: z.string().min(1),
  textHash: z.string().min(1),
  status: QuestionStatusSchema,
  createdAt: z.string().datetime(),
});
export type CseFlashcard = z.infer<typeof CseFlashcardSchema>;

/** Table 7: cse-feed-cards (PK: cardId) */
export const CseFeedCardSchema = z.object({
  cardId: z.string().min(1),
  category: CategorySchema,
  topic: z.string().min(1),
  kind: FeedKindSchema,
  title: z.string().min(1),
  body: z.string().min(1),
  quiz: MiniQuizPayloadSchema.optional(),
  sourceChunkId: z.string().min(1),
  textHash: z.string().min(1),
  status: QuestionStatusSchema,
  reportCount: z.number().int().min(0).default(0),
  createdAt: z.string().datetime(),
});
export type CseFeedCard = z.infer<typeof CseFeedCardSchema>;

/** Table 8: cse-attempts (PK: userId, SK: startedAt#attemptId) */
export const AttemptFrozenQuestionSchema = z.object({
  questionId: z.string().min(1),
  optionOrder: z.array(z.string().min(1)).length(4),
});
export type AttemptFrozenQuestion = z.infer<typeof AttemptFrozenQuestionSchema>;

export const AttemptAnswerItemSchema = z.object({
  chosenOptionId: z.string().nullable(),
  flagged: z.boolean().default(false),
});
export type AttemptAnswerItem = z.infer<typeof AttemptAnswerItemSchema>;

export const CategoryScoreBreakdownSchema = z.object({
  category: CategorySchema,
  total: z.number().int().min(0),
  correct: z.number().int().min(0),
  percent: z.number().min(0).max(100),
});
export type CategoryScoreBreakdown = z.infer<typeof CategoryScoreBreakdownSchema>;

export const CseAttemptSchema = z.object({
  userId: z.string().min(1),
  attemptId: z.string().min(1),
  startedAtAttemptId: z.string().min(1), // "${startedAt}#${attemptId}"
  mode: ExamModeSchema,
  track: TrackSchema,
  category: CategorySchema.optional(),
  questions: z.array(AttemptFrozenQuestionSchema).min(1),
  answers: z.record(z.string(), AttemptAnswerItemSchema).default({}),
  secondsPerItem: z.number().int().positive().default(60),
  startedAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  submittedAt: z.string().datetime().optional(),
  status: AttemptStatusSchema,
  score: z.number().min(0).max(100).optional(),
  perCategory: z.array(CategoryScoreBreakdownSchema).optional(),
});
export type CseAttempt = z.infer<typeof CseAttemptSchema>;

/** Table 9: cse-seen (PK: userId, SK: questionId) */
export const CseSeenSchema = z.object({
  userId: z.string().min(1),
  questionId: z.string().min(1),
  lastSeenAt: z.string().datetime(),
  timesSeen: z.number().int().min(1).default(1),
});
export type CseSeen = z.infer<typeof CseSeenSchema>;

/** Table 10: cse-vault (PK: userId, SK: questionId) */
export const CseVaultSchema = z.object({
  userId: z.string().min(1),
  questionId: z.string().min(1),
  missedAt: z.string().datetime(),
  correctStreak: z.number().int().min(0).default(0),
  graduated: z.boolean().default(false),
});
export type CseVault = z.infer<typeof CseVaultSchema>;

/** Table 11: cse-flashcard-progress (PK: userId, SK: cardId) */
export const CseFlashcardProgressSchema = z.object({
  userId: z.string().min(1),
  cardId: z.string().min(1),
  box: z.number().int().min(1).max(5).default(1),
  dueAt: z.string().datetime(),
});
export type CseFlashcardProgress = z.infer<typeof CseFlashcardProgressSchema>;

/** Table 12: cse-feed-progress (PK: userId, SK: cardId) */
export const CseFeedProgressSchema = z.object({
  userId: z.string().min(1),
  cardId: z.string().min(1),
  state: FeedStateSchema,
  updatedAt: z.string().datetime(),
});
export type CseFeedProgress = z.infer<typeof CseFeedProgressSchema>;

/** Table 13: cse-generation-jobs (PK: jobId) */
export const CseGenerationJobSchema = z.object({
  jobId: z.string().min(1),
  resourceId: z.string().min(1),
  kind: GenerationKindSchema,
  requested: z.number().int().min(1),
  created: z.number().int().min(0).default(0),
  held: z.number().int().min(0).default(0),
  status: JobStatusSchema,
  errorMessage: z.string().optional(),
  createdAt: z.string().datetime(),
});
export type CseGenerationJob = z.infer<typeof CseGenerationJobSchema>;

// ============================================================================
// 4. Authentication & Session Schemas (Section 8)
// ============================================================================

export const CognitoJwtClaimsSchema = z.object({
  sub: z.string().min(1),
  email: z.string().email().optional(),
  name: z.string().optional(),
  "cognito:groups": z.array(z.string()).default([]),
  iss: z.string().min(1),
  exp: z.number().int(),
  iat: z.number().int().optional(),
});
export type CognitoJwtClaims = z.infer<typeof CognitoJwtClaimsSchema>;

export const SessionUserSchema = z.object({
  userId: z.string().min(1),
  email: z.string().email(),
  displayName: z.string().min(1),
  groups: z.array(z.string()).default([]),
  isAdmin: z.boolean().default(false),
  expiresAt: z.number().int(),
});
export type SessionUser = z.infer<typeof SessionUserSchema>;

export const SignInInputSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(6, "Please enter your password (at least 6 characters)."),
});
export type SignInInput = z.infer<typeof SignInInputSchema>;

export const StrongPasswordSchema = z
  .string()
  .min(8, "Your password must be at least 8 characters long.")
  .refine(
    (val) => /[A-Z]/.test(val),
    "Your password must include at least 1 uppercase letter (A-Z)."
  )
  .refine(
    (val) => /[a-z]/.test(val),
    "Your password must include at least 1 lowercase letter (a-z)."
  )
  .refine(
    (val) => /[0-9]/.test(val),
    "Your password must include at least 1 number (0-9)."
  )
  .refine(
    (val) => /[!@#$%^&*\-_+=.?]/.test(val),
    "Your password must include at least 1 symbol (!@#$%^&*-_)."
  );

export const SignUpInputSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name."),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: StrongPasswordSchema,
});
export type SignUpInput = z.infer<typeof SignUpInputSchema>;

export const ConfirmSignUpInputSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  code: z.string().trim().min(4, "Please enter the confirmation code from your email."),
});
export type ConfirmSignUpInput = z.infer<typeof ConfirmSignUpInputSchema>;

export const ResendCodeInputSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
});
export type ResendCodeInput = z.infer<typeof ResendCodeInputSchema>;

export const ForgotPasswordInputSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
});
export type ForgotPasswordInput = z.infer<typeof ForgotPasswordInputSchema>;

export const ResetPasswordInputSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  code: z.string().trim().min(4, "Please enter the verification code from your email."),
  newPassword: StrongPasswordSchema,
});
export type ResetPasswordInput = z.infer<typeof ResetPasswordInputSchema>;

export const SignUpResultSchema = z.object({
  userId: z.string().min(1),
  email: z.string().email(),
  displayName: z.string().min(1),
  confirmed: z.boolean(),
  destination: z.string().optional(),
});
export type SignUpResult = z.infer<typeof SignUpResultSchema>;

// ============================================================================
// 5. Admin File Reading & Console Schemas (Section 7)
// ============================================================================

export const AllowedFileExtensionSchema = z.enum([".pdf", ".txt", ".md", ".docx"]);
export type AllowedFileExtension = z.infer<typeof AllowedFileExtensionSchema>;

export const AdminUploadFileInputSchema = z.object({
  title: z.string().trim().min(1, "Please enter a title for this file."),
  fileName: z
    .string()
    .trim()
    .min(1, "Please choose a file to upload.")
    .refine(
      (name) => /\.(pdf|txt|md|docx)$/i.test(name),
      "Only .pdf, .txt, .md, and .docx files are accepted."
    ),
  category: CategorySchema.nullable().default(null),
  content: z.string().default(""),
  isBase64: z.boolean().default(false),
});
export type AdminUploadFileInput = z.infer<typeof AdminUploadFileInputSchema>;

export const AdminUpdateChunkTagsInputSchema = z.object({
  resourceId: z.string().min(1),
  chunkIndex: z.number().int().min(0),
  category: CategorySchema,
  topic: z.string().trim().min(1, "Please enter a topic name."),
});
export type AdminUpdateChunkTagsInput = z.infer<typeof AdminUpdateChunkTagsInputSchema>;

export const AdminUpdateHeldItemInputSchema = z.object({
  questionId: z.string().min(1),
  action: z.enum(["approve", "retire", "fix"]),
  stem: z.string().min(1).optional(),
  explanation: z.string().min(1).optional(),
  correctOptionId: z.string().min(1).optional(),
  options: FourOptionsSchema.optional(),
});
export type AdminUpdateHeldItemInput = z.infer<typeof AdminUpdateHeldItemInputSchema>;

// ============================================================================
// 6. AI Generation & Blind Check Schemas (Section 7.4)
// ============================================================================

export const QuestionAngleSchema = z.enum([
  "definition",
  "application",
  "which_is_not_true",
  "fill_in_the_blank",
  "scenario",
]);
export type QuestionAngle = z.infer<typeof QuestionAngleSchema>;

export const AiGeneratedQuestionDraftSchema = z
  .object({
    stem: z.string().min(10),
    options: FourOptionsSchema,
    correctOptionId: z.string().min(1),
    explanation: z.string().min(5),
    difficulty: DifficultySchema,
  })
  .refine(
    (q) => q.options.some((opt) => opt.id === q.correctOptionId),
    {
      message: "Generated correctOptionId must match one of the 4 option ids",
      path: ["correctOptionId"],
    }
  );
export type AiGeneratedQuestionDraft = z.infer<typeof AiGeneratedQuestionDraftSchema>;

export const AiBlindCheckResultSchema = z.object({
  stepByStepSolution: z.string().min(1),
  chosenOptionId: z.string().min(1),
  isUnambiguous: z.boolean(),
  notes: z.string().optional(),
});
export type AiBlindCheckResult = z.infer<typeof AiBlindCheckResultSchema>;

export const AiGeneratedFlashcardDraftSchema = z.object({
  front: z.string().min(5),
  back: z.string().min(5),
});
export type AiGeneratedFlashcardDraft = z.infer<typeof AiGeneratedFlashcardDraftSchema>;

export const AiGeneratedFeedCardDraftSchema = z.object({
  kind: FeedKindSchema,
  title: z.string().min(3),
  body: z.string().min(5),
  quiz: MiniQuizPayloadSchema.optional(),
});
export type AiGeneratedFeedCardDraft = z.infer<typeof AiGeneratedFeedCardDraftSchema>;

export const AdminGenerateInputSchema = z.object({
  resourceId: z.string().optional(),
  category: CategorySchema.optional(),
  topic: z.string().optional(),
  kind: GenerationKindSchema.default("question"),
  count: z.number().int().min(1).max(25).default(5),
  track: TrackSchema.default("professional"),
});
export type AdminGenerateInput = z.infer<typeof AdminGenerateInputSchema>;

export const LearnerReportInputSchema = z.object({
  itemType: z.enum(["question", "feed_card"]),
  itemId: z.string().min(1),
  reason: z.string().trim().max(300).optional(),
});
export type LearnerReportInput = z.infer<typeof LearnerReportInputSchema>;

// ============================================================================
// 7. Exam Terminal Schemas (Section 4)
// ============================================================================

export const StartExamInputSchema = z.object({
  mode: ExamModeSchema.default("quickie"),
  track: TrackSchema.default("professional"),
  category: CategorySchema.optional(),
});
export type StartExamInput = z.infer<typeof StartExamInputSchema>;

export const SaveExamAnswerInputSchema = z.object({
  questionId: z.string().min(1),
  chosenOptionId: z.string().nullable().optional(),
  flagged: z.boolean().optional(),
});
export type SaveExamAnswerInput = z.infer<typeof SaveExamAnswerInputSchema>;

export const FinishExamInputSchema = z.object({
  reason: z.enum(["manual", "time_up"]).default("manual"),
  answers: z
    .record(z.string(), z.string().nullable())
    .optional(),
});
export type FinishExamInput = z.infer<typeof FinishExamInputSchema>;

// ============================================================================
// 8. Flashcards Schemas (Section 5)
// ============================================================================

export const FlashcardRatingSchema = z.enum(["knew_it", "almost", "not_yet"]);
export type FlashcardRating = z.infer<typeof FlashcardRatingSchema>;

export const RateFlashcardInputSchema = z.object({
  cardId: z.string().min(1),
  rating: FlashcardRatingSchema,
});
export type RateFlashcardInput = z.infer<typeof RateFlashcardInputSchema>;

// ============================================================================
// 9. Study Feed Schemas (Section 6)
// ============================================================================

export const FeedTabSchema = z.enum([
  "for_you",
  "verbal",
  "analytical",
  "numerical",
  "general_info",
  "clerical",
]);
export type FeedTab = z.infer<typeof FeedTabSchema>;

export const FeedActionTypeSchema = z.enum([
  "got_it",
  "show_again",
  "save",
  "unsave",
]);
export type FeedActionType = z.infer<typeof FeedActionTypeSchema>;

export const RecordFeedActionInputSchema = z.object({
  cardId: z.string().min(1),
  action: FeedActionTypeSchema,
});
export type RecordFeedActionInput = z.infer<typeof RecordFeedActionInputSchema>;

// ============================================================================
// 10. Wire Error Contract
// ============================================================================

export const ApiErrorSchema = z.object({
  error: z.string().min(1),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;
