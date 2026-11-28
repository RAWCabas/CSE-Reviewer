import {
  Category,
  QuestionStatus,
  CseUser,
  CseResource,
  CseChunk,
  CseQuestion,
  CsePassage,
  CseFlashcard,
  CseFeedCard,
  CseAttempt,
  CseSeen,
  CseVault,
  CseFlashcardProgress,
  CseFeedProgress,
  CseGenerationJob,
} from "@/lib/schemas/schema";
import {
  Subject,
  Topic,
  Question,
  Passage,
  Lesson,
  Flashcard,
  ContentSet,
} from "@/lib/schemas/content";
import { QuizAttempt } from "@/lib/schemas/quiz";
import { TopicStat, MistakeEntry, FlashcardProgress } from "@/lib/schemas/progress";

export interface ICseRepository {
  // ==========================================================================
  // Section 12 Tables (13 Tables)
  // ==========================================================================

  // 1. cse-users
  getUser(userId: string): Promise<CseUser | null>;
  putUser(user: CseUser): Promise<CseUser>;

  // 2. cse-resources
  getResource(resourceId: string): Promise<CseResource | null>;
  listResources(): Promise<CseResource[]>;
  putResource(resource: CseResource): Promise<CseResource>;
  removeResourceAndRetireItems(resourceId: string): Promise<void>;

  // 3. cse-chunks
  putChunks(chunks: CseChunk[]): Promise<void>;
  getChunksByResource(resourceId: string): Promise<CseChunk[]>;
  getChunk(resourceId: string, chunkIndex: number): Promise<CseChunk | null>;

  // 4. cse-questions
  putCseQuestion(question: CseQuestion): Promise<CseQuestion>;
  getCseQuestion(questionId: string): Promise<CseQuestion | null>;
  listCseQuestionsByCategoryStatus(
    category: Category,
    status: QuestionStatus,
    topic?: string
  ): Promise<CseQuestion[]>;
  listAllCseQuestions(status?: QuestionStatus): Promise<CseQuestion[]>;
  findQuestionByHash(textHash: string): Promise<CseQuestion | null>;

  // 5. cse-passages
  putCsePassage(passage: CsePassage): Promise<CsePassage>;
  getCsePassage(passageId: string): Promise<CsePassage | null>;

  // 6. cse-flashcards
  putCseFlashcard(card: CseFlashcard): Promise<CseFlashcard>;
  getCseFlashcard(cardId: string): Promise<CseFlashcard | null>;
  listCseFlashcardsByCategoryStatus(
    category: Category,
    status: QuestionStatus
  ): Promise<CseFlashcard[]>;

  // 7. cse-feed-cards
  putCseFeedCard(card: CseFeedCard): Promise<CseFeedCard>;
  getCseFeedCard(cardId: string): Promise<CseFeedCard | null>;
  listCseFeedCardsByCategoryStatus(
    category: Category,
    status: QuestionStatus
  ): Promise<CseFeedCard[]>;

  // 8. cse-attempts
  putCseAttempt(attempt: CseAttempt): Promise<CseAttempt>;
  getCseAttempt(userId: string, attemptId: string): Promise<CseAttempt | null>;
  listCseAttemptsByUser(userId: string): Promise<CseAttempt[]>;

  // 9. cse-seen
  getSeenQuestions(userId: string): Promise<CseSeen[]>;
  markQuestionSeen(userId: string, questionId: string, seenAt: string): Promise<CseSeen>;

  // 10. cse-vault
  getCseVaultEntries(userId: string): Promise<CseVault[]>;
  putCseVaultEntry(entry: CseVault): Promise<CseVault>;

  // 11. cse-flashcard-progress
  getCseFlashcardProgress(userId: string, dueBeforeIso?: string): Promise<CseFlashcardProgress[]>;
  putCseFlashcardProgress(progress: CseFlashcardProgress): Promise<CseFlashcardProgress>;

  // 12. cse-feed-progress
  getCseFeedProgress(userId: string): Promise<CseFeedProgress[]>;
  putCseFeedProgress(progress: CseFeedProgress): Promise<CseFeedProgress>;

  // 13. cse-generation-jobs
  putGenerationJob(job: CseGenerationJob): Promise<CseGenerationJob>;
  getGenerationJob(jobId: string): Promise<CseGenerationJob | null>;
  listGenerationJobs(): Promise<CseGenerationJob[]>;

  // Account Deletion across all cse-* tables
  deleteUserData(userId: string): Promise<void>;

  // ==========================================================================
  // Compatibility Accessors (Used by UI screens until Steps 6–9)
  // ==========================================================================
  getSubjects(): Promise<Subject[]>;
  getTopics(subjectId?: string): Promise<Topic[]>;
  getContentSets(): Promise<ContentSet[]>;
  getQuestions(filter?: {
    subjectId?: string;
    topicId?: string;
    level?: string;
    status?: string;
    limit?: number;
  }): Promise<Question[]>;
  getQuestionById(id: string): Promise<Question | null>;
  getPassageById(id: string): Promise<Passage | null>;
  getLessons(topicId?: string): Promise<Lesson[]>;
  getLessonById(id: string): Promise<Lesson | null>;
  getFlashcards(filter?: { subjectId?: string; topicId?: string }): Promise<Flashcard[]>;
  saveQuizAttempt(attempt: QuizAttempt): Promise<QuizAttempt>;
  getQuizAttempt(id: string): Promise<QuizAttempt | null>;
  getUserAttempts(userId: string): Promise<QuizAttempt[]>;
  getTopicStats(userId: string): Promise<TopicStat[]>;
  updateTopicStat(stat: TopicStat): Promise<void>;
  getMistakeVault(userId: string, filter?: { status?: "active" | "graduated" }): Promise<MistakeEntry[]>;
  recordMistake(entry: MistakeEntry): Promise<void>;
  updateMistake(entry: MistakeEntry): Promise<void>;
  getFlashcardProgress(userId: string): Promise<FlashcardProgress[]>;
  updateFlashcardProgress(progress: FlashcardProgress): Promise<void>;
}
