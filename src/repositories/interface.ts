import {
  Subject,
  Topic,
  Question,
  Passage,
  Lesson,
  Flashcard,
  ContentSet,
} from "@/lib/schemas/content";
import { QuizAttempt, AttemptAnswer } from "@/lib/schemas/quiz";
import { TopicStat, MistakeEntry, FlashcardProgress } from "@/lib/schemas/progress";

export interface ICseRepository {
  // Content Taxonomy
  getSubjects(): Promise<Subject[]>;
  getTopics(subjectId?: string): Promise<Topic[]>;
  getContentSets(): Promise<ContentSet[]>;
  
  // Questions & Passages
  getQuestions(filter?: {
    subjectId?: string;
    topicId?: string;
    level?: string;
    status?: string;
    limit?: number;
  }): Promise<Question[]>;
  getQuestionById(id: string): Promise<Question | null>;
  getPassageById(id: string): Promise<Passage | null>;
  
  // Lessons & Flashcards
  getLessons(topicId?: string): Promise<Lesson[]>;
  getLessonById(id: string): Promise<Lesson | null>;
  getFlashcards(filter?: { subjectId?: string; topicId?: string }): Promise<Flashcard[]>;

  // Quiz Attempts
  saveQuizAttempt(attempt: QuizAttempt): Promise<QuizAttempt>;
  getQuizAttempt(id: string): Promise<QuizAttempt | null>;
  getUserAttempts(userId: string): Promise<QuizAttempt[]>;

  // Progress & Mistake Vault
  getTopicStats(userId: string): Promise<TopicStat[]>;
  updateTopicStat(stat: TopicStat): Promise<void>;
  getMistakeVault(userId: string, filter?: { status?: "active" | "graduated" }): Promise<MistakeEntry[]>;
  recordMistake(entry: MistakeEntry): Promise<void>;
  updateMistake(entry: MistakeEntry): Promise<void>;

  // Flashcard SRS
  getFlashcardProgress(userId: string): Promise<FlashcardProgress[]>;
  updateFlashcardProgress(progress: FlashcardProgress): Promise<void>;
}
