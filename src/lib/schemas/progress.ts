import { z } from "zod";

export const TopicStatSchema = z.object({
  userId: z.string(),
  topicId: z.string(),
  subjectId: z.string(),
  totalAnswered: z.number().default(0),
  totalCorrect: z.number().default(0),
  accuracyPercentage: z.number().default(0),
  avgTimeSeconds: z.number().default(0),
  lastAttemptedAt: z.string(),
});
export type TopicStat = z.infer<typeof TopicStatSchema>;

export const MistakeEntrySchema = z.object({
  id: z.string(),
  userId: z.string(),
  questionId: z.string(),
  topicId: z.string(),
  subjectId: z.string(),
  failureCount: z.number().default(1),
  consecutiveCorrect: z.number().default(0), // graduates out of the vault when reaching 2
  status: z.enum(["active", "graduated"]).default("active"),
  lastAttemptedAt: z.string(),
});
export type MistakeEntry = z.infer<typeof MistakeEntrySchema>;

export const FlashcardProgressSchema = z.object({
  id: z.string(),
  userId: z.string(),
  cardId: z.string(),
  box: z.number().min(1).max(3).default(1),
  timesReviewed: z.number().default(0),
  lastReviewedAt: z.string(),
  nextReviewDate: z.string(),
});
export type FlashcardProgress = z.infer<typeof FlashcardProgressSchema>;
