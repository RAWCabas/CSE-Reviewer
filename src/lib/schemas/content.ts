import { z } from "zod";

export const ExamLevelSchema = z.enum(["professional", "subprofessional", "both"]);
export type ExamLevel = z.infer<typeof ExamLevelSchema>;

export const ContentStatusSchema = z.enum(["draft", "approved", "rejected", "archived"]);
export type ContentStatus = z.infer<typeof ContentStatusSchema>;

export const VerificationStatusSchema = z.enum(["verified", "mismatch_flagged", "unverified"]);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const DifficultySchema = z.enum(["easy", "medium", "hard"]);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const OptionSchema = z.object({
  id: z.string(), // e.g. "opt_1", "opt_2" (immutable id, never letter A/B)
  text: z.string().min(1),
});
export type Option = z.infer<typeof OptionSchema>;

export const QuestionSchema = z.object({
  id: z.string(),
  contentSetId: z.string(),
  subjectId: z.string(),
  topicId: z.string(),
  passageId: z.string().optional(),
  level: ExamLevelSchema,
  text: z.string().min(1),
  options: z.tuple([OptionSchema, OptionSchema, OptionSchema, OptionSchema]), // exactly 4 options for CSC format
  correctOptionId: z.string(),
  explanation: z.string(),
  trapExplanation: z.string().optional(),
  difficulty: DifficultySchema,
  sourcePage: z.number().optional(),
  imageKey: z.string().optional(),
  status: ContentStatusSchema,
  verificationStatus: VerificationStatusSchema.default("verified"),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Question = z.infer<typeof QuestionSchema>;

export const PassageSchema = z.object({
  id: z.string(),
  contentSetId: z.string(),
  subjectId: z.string(),
  topicId: z.string(),
  title: z.string().optional(),
  text: z.string().min(1),
  sourcePage: z.number().optional(),
  createdAt: z.string(),
});
export type Passage = z.infer<typeof PassageSchema>;

export const LessonSchema = z.object({
  id: z.string(),
  contentSetId: z.string(),
  subjectId: z.string(),
  topicId: z.string(),
  title: z.string(),
  body: z.string(),
  cheatSheet: z.string().optional(),
  order: z.number().default(1),
  status: ContentStatusSchema.default("approved"),
  sourcePage: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Lesson = z.infer<typeof LessonSchema>;

export const FlashcardSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  topicId: z.string(),
  front: z.string().min(1),
  back: z.string().min(1),
  category: z.string(),
  mnemonic: z.string().optional(),
  tags: z.array(z.string()).default([]),
  box: z.number().min(1).max(3).default(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Flashcard = z.infer<typeof FlashcardSchema>;

export const SubjectSchema = z.object({
  id: z.string(), // "verbal", "analytical", "numerical", "gen_info", "clerical"
  name: z.string(),
  description: z.string(),
  weightPercentage: z.number(),
  order: z.number(),
});
export type Subject = z.infer<typeof SubjectSchema>;

export const TopicSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  name: z.string(),
  description: z.string().optional(),
  order: z.number(),
});
export type Topic = z.infer<typeof TopicSchema>;

export const ContentSetSchema = z.object({
  id: z.string(),
  name: z.string(),
  examYear: z.number(),
  level: ExamLevelSchema,
  status: z.enum(["draft", "active", "archived"]),
  sourceFileNames: z.array(z.string()).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ContentSet = z.infer<typeof ContentSetSchema>;
