import { z } from "zod";
import { OptionSchema } from "./content";

export const QuizTypeSchema = z.enum([
  "diagnostic",
  "sprint",
  "mini_mock",
  "full_mock",
  "weakness_drill",
  "topic_drill",
  "mistake_review",
]);
export type QuizType = z.infer<typeof QuizTypeSchema>;

export const ShuffledQuestionSchema = z.object({
  questionId: z.string(),
  subjectId: z.string(),
  topicId: z.string(),
  passageId: z.string().optional(),
  text: z.string(),
  options: z.array(OptionSchema),
  explanation: z.string().optional(),
  trapExplanation: z.string().optional(),
});
export type ShuffledQuestion = z.infer<typeof ShuffledQuestionSchema>;

export const SubtestScoreSchema = z.object({
  subjectId: z.string(),
  subjectName: z.string(),
  totalItems: z.number(),
  correctItems: z.number(),
  percentage: z.number(),
  passed: z.boolean(), // >= 80.00% benchmark
});
export type SubtestScore = z.infer<typeof SubtestScoreSchema>;

export const ScoreSummarySchema = z.object({
  totalItems: z.number(),
  correctItems: z.number(),
  percentage: z.number(),
  passed: z.boolean(), // overall >= 80.00%
  timeSpentSeconds: z.number(),
  subtestScores: z.array(SubtestScoreSchema),
});
export type ScoreSummary = z.infer<typeof ScoreSummarySchema>;

export const QuizAttemptSchema = z.object({
  id: z.string(),
  userId: z.string(),
  quizType: QuizTypeSchema,
  level: z.enum(["professional", "subprofessional"]),
  timeLimitSeconds: z.number().nullable(),
  status: z.enum(["in_progress", "submitted", "abandoned"]),
  startedAt: z.string(),
  submittedAt: z.string().optional(),
  questions: z.array(ShuffledQuestionSchema),
  answers: z.record(z.string(), z.string().nullable()).default({}), // questionId -> chosenOptionId
  flaggedQuestionIds: z.array(z.string()).default([]),
  eliminatedOptionIds: z.record(z.string(), z.array(z.string())).default({}), // questionId -> array of eliminated optionIds
  score: ScoreSummarySchema.optional(),
});
export type QuizAttempt = z.infer<typeof QuizAttemptSchema>;

export const AttemptAnswerSchema = z.object({
  attemptId: z.string(),
  questionId: z.string(),
  chosenOptionId: z.string().nullable(),
  isCorrect: z.boolean(),
  timeSpentSeconds: z.number().default(0),
  flaggedForReview: z.boolean().default(false),
  answeredAt: z.string(),
});
export type AttemptAnswer = z.infer<typeof AttemptAnswerSchema>;
