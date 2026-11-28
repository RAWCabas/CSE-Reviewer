import fs from "fs";
import path from "path";
import { ICseRepository } from "./interface";
import {
  Category,
  QuestionStatus,
  CseUser,
  CseUserSchema,
  CseResource,
  CseResourceSchema,
  CseChunk,
  CseChunkSchema,
  CseQuestion,
  CseQuestionSchema,
  CsePassage,
  CsePassageSchema,
  CseFlashcard,
  CseFlashcardSchema,
  CseFeedCard,
  CseFeedCardSchema,
  CseAttempt,
  CseAttemptSchema,
  CseSeen,
  CseSeenSchema,
  CseVault,
  CseVaultSchema,
  CseFlashcardProgress,
  CseFlashcardProgressSchema,
  CseFeedProgress,
  CseFeedProgressSchema,
  CseGenerationJob,
  CseGenerationJobSchema,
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

export interface DatabaseSchema {
  // Section 12 Tables
  cseUsers: CseUser[];
  cseResources: CseResource[];
  cseChunks: CseChunk[];
  cseQuestions: CseQuestion[];
  csePassages: CsePassage[];
  cseFlashcards: CseFlashcard[];
  cseFeedCards: CseFeedCard[];
  cseAttempts: CseAttempt[];
  cseSeen: CseSeen[];
  cseVault: CseVault[];
  cseFlashcardProgress: CseFlashcardProgress[];
  cseFeedProgress: CseFeedProgress[];
  cseGenerationJobs: CseGenerationJob[];

  // Compatibility collections
  subjects: Subject[];
  topics: Topic[];
  contentSets: ContentSet[];
  questions: Question[];
  passages: Passage[];
  lessons: Lesson[];
  flashcards: Flashcard[];
  attempts: QuizAttempt[];
  topicStats: TopicStat[];
  mistakeVault: MistakeEntry[];
  flashcardProgress: FlashcardProgress[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "cse-db.json");

const DEFAULT_DB: DatabaseSchema = {
  cseUsers: [],
  cseResources: [],
  cseChunks: [],
  cseQuestions: [],
  csePassages: [],
  cseFlashcards: [],
  cseFeedCards: [],
  cseAttempts: [],
  cseSeen: [],
  cseVault: [],
  cseFlashcardProgress: [],
  cseFeedProgress: [],
  cseGenerationJobs: [],
  subjects: [],
  topics: [],
  contentSets: [],
  questions: [],
  passages: [],
  lessons: [],
  flashcards: [],
  attempts: [],
  topicStats: [],
  mistakeVault: [],
  flashcardProgress: [],
};

export class MemoryCseRepository implements ICseRepository {
  private db: DatabaseSchema = { ...DEFAULT_DB };
  private initialized = false;

  constructor() {
    this.ensureInitialized();
  }

  private ensureInitialized() {
    if (this.initialized) return;

    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        const parsed = JSON.parse(raw);
        this.db = {
          ...DEFAULT_DB,
          ...parsed,
        };
      } else {
        this.saveDb();
      }
    } catch {
      this.db = { ...DEFAULT_DB };
    }

    this.initialized = true;
  }

  private saveDb() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.db, null, 2), "utf-8");
    } catch {}
  }

  public seedDatabase(data: Partial<DatabaseSchema>) {
    this.ensureInitialized();
    this.db = {
      ...this.db,
      ...data,
    };
    this.saveDb();
  }

  // ==========================================================================
  // Section 12 Tables Implementation
  // ==========================================================================

  // 1. cse-users
  async getUser(userId: string): Promise<CseUser | null> {
    this.ensureInitialized();
    return this.db.cseUsers.find((u) => u.userId === userId) || null;
  }

  async putUser(user: CseUser): Promise<CseUser> {
    this.ensureInitialized();
    const validated = CseUserSchema.parse(user);
    const idx = this.db.cseUsers.findIndex((u) => u.userId === validated.userId);
    if (idx >= 0) this.db.cseUsers[idx] = validated;
    else this.db.cseUsers.push(validated);
    this.saveDb();
    return validated;
  }

  // 2. cse-resources
  async getResource(resourceId: string): Promise<CseResource | null> {
    this.ensureInitialized();
    return this.db.cseResources.find((r) => r.resourceId === resourceId) || null;
  }

  async listResources(): Promise<CseResource[]> {
    this.ensureInitialized();
    return [...this.db.cseResources].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async putResource(resource: CseResource): Promise<CseResource> {
    this.ensureInitialized();
    const validated = CseResourceSchema.parse(resource);
    const idx = this.db.cseResources.findIndex((r) => r.resourceId === validated.resourceId);
    if (idx >= 0) this.db.cseResources[idx] = validated;
    else this.db.cseResources.push(validated);
    this.saveDb();
    return validated;
  }

  async removeResourceAndRetireItems(resourceId: string): Promise<void> {
    this.ensureInitialized();
    this.db.cseResources = this.db.cseResources.filter((r) => r.resourceId !== resourceId);
    const chunkIds = new Set(
      this.db.cseChunks
        .filter((c) => c.resourceId === resourceId)
        .map((c) => `${c.resourceId}#${c.chunkIndex}`)
    );
    this.db.cseChunks = this.db.cseChunks.filter((c) => c.resourceId !== resourceId);

    this.db.cseQuestions = this.db.cseQuestions.map((q) =>
      q.resourceId === resourceId || chunkIds.has(q.sourceChunkId)
        ? { ...q, status: "retired" as const }
        : q
    );
    this.db.cseFlashcards = this.db.cseFlashcards.map((f) =>
      chunkIds.has(f.sourceChunkId) || f.sourceChunkId.startsWith(`${resourceId}#`)
        ? { ...f, status: "retired" as const }
        : f
    );
    this.db.cseFeedCards = this.db.cseFeedCards.map((fc) =>
      chunkIds.has(fc.sourceChunkId) || fc.sourceChunkId.startsWith(`${resourceId}#`)
        ? { ...fc, status: "retired" as const }
        : fc
    );
    this.saveDb();
  }

  // 3. cse-chunks
  async putChunks(chunks: CseChunk[]): Promise<void> {
    this.ensureInitialized();
    for (const chunk of chunks) {
      const validated = CseChunkSchema.parse(chunk);
      const idx = this.db.cseChunks.findIndex(
        (c) => c.resourceId === validated.resourceId && c.chunkIndex === validated.chunkIndex
      );
      if (idx >= 0) this.db.cseChunks[idx] = validated;
      else this.db.cseChunks.push(validated);
    }
    this.saveDb();
  }

  async getChunksByResource(resourceId: string): Promise<CseChunk[]> {
    this.ensureInitialized();
    return this.db.cseChunks
      .filter((c) => c.resourceId === resourceId)
      .sort((a, b) => a.chunkIndex - b.chunkIndex);
  }

  async getChunk(resourceId: string, chunkIndex: number): Promise<CseChunk | null> {
    this.ensureInitialized();
    return (
      this.db.cseChunks.find(
        (c) => c.resourceId === resourceId && c.chunkIndex === chunkIndex
      ) || null
    );
  }

  // 4. cse-questions
  async putCseQuestion(question: CseQuestion): Promise<CseQuestion> {
    this.ensureInitialized();
    const validated = CseQuestionSchema.parse(question);
    const idx = this.db.cseQuestions.findIndex((q) => q.questionId === validated.questionId);
    if (idx >= 0) this.db.cseQuestions[idx] = validated;
    else this.db.cseQuestions.push(validated);
    this.saveDb();
    return validated;
  }

  async getCseQuestion(questionId: string): Promise<CseQuestion | null> {
    this.ensureInitialized();
    return this.db.cseQuestions.find((q) => q.questionId === questionId) || null;
  }

  async listCseQuestionsByCategoryStatus(
    category: Category,
    status: QuestionStatus,
    topic?: string
  ): Promise<CseQuestion[]> {
    this.ensureInitialized();
    return this.db.cseQuestions.filter(
      (q) =>
        q.category === category &&
        q.status === status &&
        (!topic || q.topic === topic)
    );
  }

  async listAllCseQuestions(status?: QuestionStatus): Promise<CseQuestion[]> {
    this.ensureInitialized();
    if (!status) return [...this.db.cseQuestions];
    return this.db.cseQuestions.filter((q) => q.status === status);
  }

  async findQuestionByHash(textHash: string): Promise<CseQuestion | null> {
    this.ensureInitialized();
    return this.db.cseQuestions.find((q) => q.textHash === textHash) || null;
  }

  // 5. cse-passages
  async putCsePassage(passage: CsePassage): Promise<CsePassage> {
    this.ensureInitialized();
    const validated = CsePassageSchema.parse(passage);
    const idx = this.db.csePassages.findIndex((p) => p.passageId === validated.passageId);
    if (idx >= 0) this.db.csePassages[idx] = validated;
    else this.db.csePassages.push(validated);
    this.saveDb();
    return validated;
  }

  async getCsePassage(passageId: string): Promise<CsePassage | null> {
    this.ensureInitialized();
    return this.db.csePassages.find((p) => p.passageId === passageId) || null;
  }

  // 6. cse-flashcards
  async putCseFlashcard(card: CseFlashcard): Promise<CseFlashcard> {
    this.ensureInitialized();
    const validated = CseFlashcardSchema.parse(card);
    const idx = this.db.cseFlashcards.findIndex((c) => c.cardId === validated.cardId);
    if (idx >= 0) this.db.cseFlashcards[idx] = validated;
    else this.db.cseFlashcards.push(validated);
    this.saveDb();
    return validated;
  }

  async getCseFlashcard(cardId: string): Promise<CseFlashcard | null> {
    this.ensureInitialized();
    return this.db.cseFlashcards.find((c) => c.cardId === cardId) || null;
  }

  async listCseFlashcardsByCategoryStatus(
    category: Category,
    status: QuestionStatus
  ): Promise<CseFlashcard[]> {
    this.ensureInitialized();
    return this.db.cseFlashcards.filter(
      (c) => c.category === category && c.status === status
    );
  }

  // 7. cse-feed-cards
  async putCseFeedCard(card: CseFeedCard): Promise<CseFeedCard> {
    this.ensureInitialized();
    const validated = CseFeedCardSchema.parse(card);
    const idx = this.db.cseFeedCards.findIndex((c) => c.cardId === validated.cardId);
    if (idx >= 0) this.db.cseFeedCards[idx] = validated;
    else this.db.cseFeedCards.push(validated);
    this.saveDb();
    return validated;
  }

  async getCseFeedCard(cardId: string): Promise<CseFeedCard | null> {
    this.ensureInitialized();
    return this.db.cseFeedCards.find((c) => c.cardId === cardId) || null;
  }

  async listCseFeedCardsByCategoryStatus(
    category: Category,
    status: QuestionStatus
  ): Promise<CseFeedCard[]> {
    this.ensureInitialized();
    return this.db.cseFeedCards.filter(
      (c) => c.category === category && c.status === status
    );
  }

  // 8. cse-attempts
  async putCseAttempt(attempt: CseAttempt): Promise<CseAttempt> {
    this.ensureInitialized();
    const validated = CseAttemptSchema.parse(attempt);
    const idx = this.db.cseAttempts.findIndex(
      (a) => a.userId === validated.userId && a.attemptId === validated.attemptId
    );
    if (idx >= 0) this.db.cseAttempts[idx] = validated;
    else this.db.cseAttempts.push(validated);
    this.saveDb();
    return validated;
  }

  async getCseAttempt(userId: string, attemptId: string): Promise<CseAttempt | null> {
    this.ensureInitialized();
    return (
      this.db.cseAttempts.find(
        (a) => a.userId === userId && a.attemptId === attemptId
      ) || null
    );
  }

  async listCseAttemptsByUser(userId: string): Promise<CseAttempt[]> {
    this.ensureInitialized();
    return this.db.cseAttempts
      .filter((a) => a.userId === userId)
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
  }

  // 9. cse-seen
  async getSeenQuestions(userId: string): Promise<CseSeen[]> {
    this.ensureInitialized();
    return this.db.cseSeen.filter((s) => s.userId === userId);
  }

  async markQuestionSeen(
    userId: string,
    questionId: string,
    seenAt: string
  ): Promise<CseSeen> {
    this.ensureInitialized();
    const idx = this.db.cseSeen.findIndex(
      (s) => s.userId === userId && s.questionId === questionId
    );
    const record: CseSeen = CseSeenSchema.parse({
      userId,
      questionId,
      lastSeenAt: seenAt,
      timesSeen: idx >= 0 ? this.db.cseSeen[idx].timesSeen + 1 : 1,
    });
    if (idx >= 0) this.db.cseSeen[idx] = record;
    else this.db.cseSeen.push(record);
    this.saveDb();
    return record;
  }

  // 10. cse-vault
  async getCseVaultEntries(userId: string): Promise<CseVault[]> {
    this.ensureInitialized();
    return this.db.cseVault.filter((v) => v.userId === userId);
  }

  async putCseVaultEntry(entry: CseVault): Promise<CseVault> {
    this.ensureInitialized();
    const validated = CseVaultSchema.parse(entry);
    const idx = this.db.cseVault.findIndex(
      (v) => v.userId === validated.userId && v.questionId === validated.questionId
    );
    if (idx >= 0) this.db.cseVault[idx] = validated;
    else this.db.cseVault.push(validated);
    this.saveDb();
    return validated;
  }

  // 11. cse-flashcard-progress
  async getCseFlashcardProgress(
    userId: string,
    dueBeforeIso?: string
  ): Promise<CseFlashcardProgress[]> {
    this.ensureInitialized();
    let list = this.db.cseFlashcardProgress.filter((p) => p.userId === userId);
    if (dueBeforeIso) {
      list = list.filter((p) => p.dueAt <= dueBeforeIso);
    }
    return list;
  }

  async putCseFlashcardProgress(
    progress: CseFlashcardProgress
  ): Promise<CseFlashcardProgress> {
    this.ensureInitialized();
    const validated = CseFlashcardProgressSchema.parse(progress);
    const idx = this.db.cseFlashcardProgress.findIndex(
      (p) => p.userId === validated.userId && p.cardId === validated.cardId
    );
    if (idx >= 0) this.db.cseFlashcardProgress[idx] = validated;
    else this.db.cseFlashcardProgress.push(validated);
    this.saveDb();
    return validated;
  }

  // 12. cse-feed-progress
  async getCseFeedProgress(userId: string): Promise<CseFeedProgress[]> {
    this.ensureInitialized();
    return this.db.cseFeedProgress.filter((p) => p.userId === userId);
  }

  async putCseFeedProgress(progress: CseFeedProgress): Promise<CseFeedProgress> {
    this.ensureInitialized();
    const validated = CseFeedProgressSchema.parse(progress);
    const idx = this.db.cseFeedProgress.findIndex(
      (p) => p.userId === validated.userId && p.cardId === validated.cardId
    );
    if (idx >= 0) this.db.cseFeedProgress[idx] = validated;
    else this.db.cseFeedProgress.push(validated);
    this.saveDb();
    return validated;
  }

  // 13. cse-generation-jobs
  async putGenerationJob(job: CseGenerationJob): Promise<CseGenerationJob> {
    this.ensureInitialized();
    const validated = CseGenerationJobSchema.parse(job);
    const idx = this.db.cseGenerationJobs.findIndex((j) => j.jobId === validated.jobId);
    if (idx >= 0) this.db.cseGenerationJobs[idx] = validated;
    else this.db.cseGenerationJobs.push(validated);
    this.saveDb();
    return validated;
  }

  async getGenerationJob(jobId: string): Promise<CseGenerationJob | null> {
    this.ensureInitialized();
    return this.db.cseGenerationJobs.find((j) => j.jobId === jobId) || null;
  }

  async listGenerationJobs(): Promise<CseGenerationJob[]> {
    this.ensureInitialized();
    return [...this.db.cseGenerationJobs].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  // Account Deletion across all tables
  async deleteUserData(userId: string): Promise<void> {
    this.ensureInitialized();
    this.db.cseUsers = this.db.cseUsers.filter((u) => u.userId !== userId);
    this.db.cseAttempts = this.db.cseAttempts.filter((a) => a.userId !== userId);
    this.db.cseSeen = this.db.cseSeen.filter((s) => s.userId !== userId);
    this.db.cseVault = this.db.cseVault.filter((v) => v.userId !== userId);
    this.db.cseFlashcardProgress = this.db.cseFlashcardProgress.filter((p) => p.userId !== userId);
    this.db.cseFeedProgress = this.db.cseFeedProgress.filter((p) => p.userId !== userId);

    this.db.attempts = this.db.attempts.filter((a) => a.userId !== userId);
    this.db.topicStats = this.db.topicStats.filter((s) => s.userId !== userId);
    this.db.mistakeVault = this.db.mistakeVault.filter((m) => m.userId !== userId);
    this.db.flashcardProgress = this.db.flashcardProgress.filter((p) => p.userId !== userId);
    this.saveDb();
  }

  // ==========================================================================
  // Compatibility Accessors
  // ==========================================================================

  async getSubjects(): Promise<Subject[]> {
    this.ensureInitialized();
    return [...this.db.subjects].sort((a, b) => a.order - b.order);
  }

  async getTopics(subjectId?: string): Promise<Topic[]> {
    this.ensureInitialized();
    if (!subjectId) return [...this.db.topics].sort((a, b) => a.order - b.order);
    return this.db.topics
      .filter((t) => t.subjectId === subjectId)
      .sort((a, b) => a.order - b.order);
  }

  async getContentSets(): Promise<ContentSet[]> {
    this.ensureInitialized();
    return [...this.db.contentSets];
  }

  async getQuestions(filter?: {
    subjectId?: string;
    topicId?: string;
    level?: string;
    status?: string;
    limit?: number;
  }): Promise<Question[]> {
    this.ensureInitialized();
    // Combine Section 12 live cseQuestions with compatibility questions list
    const fromCseQuestions: Question[] = this.db.cseQuestions
      .filter((q) => q.status === "live")
      .map((q) => ({
        id: q.questionId,
        contentSetId: q.resourceId,
        subjectId: q.category === "general_info" ? "gen_info" : q.category,
        topicId: q.topic,
        passageId: q.passageId,
        level: q.track,
        text: q.stem,
        options: q.options,
        correctOptionId: q.correctOptionId,
        explanation: q.explanation,
        difficulty: q.difficulty,
        status: "approved",
        verificationStatus: "verified",
        createdAt: q.createdAt,
        updatedAt: q.createdAt,
      }));

    const existingIds = new Set(fromCseQuestions.map((q) => q.id));
    let result = [
      ...fromCseQuestions,
      ...this.db.questions.filter((q) => !existingIds.has(q.id)),
    ];

    if (filter?.subjectId) {
      result = result.filter((q) => q.subjectId === filter.subjectId);
    }
    if (filter?.topicId) {
      result = result.filter((q) => q.topicId === filter.topicId);
    }
    if (filter?.level && filter.level !== "both") {
      result = result.filter((q) => q.level === filter.level || q.level === "both");
    }
    if (filter?.status) {
      result = result.filter((q) => q.status === filter.status);
    } else {
      result = result.filter((q) => q.status === "approved");
    }
    if (filter?.limit) {
      result = result.slice(0, filter.limit);
    }
    return result;
  }

  async getQuestionById(id: string): Promise<Question | null> {
    this.ensureInitialized();
    const cseQ = this.db.cseQuestions.find((q) => q.questionId === id);
    if (cseQ) {
      return {
        id: cseQ.questionId,
        contentSetId: cseQ.resourceId,
        subjectId: cseQ.category === "general_info" ? "gen_info" : cseQ.category,
        topicId: cseQ.topic,
        passageId: cseQ.passageId,
        level: cseQ.track,
        text: cseQ.stem,
        options: cseQ.options,
        correctOptionId: cseQ.correctOptionId,
        explanation: cseQ.explanation,
        difficulty: cseQ.difficulty,
        status: "approved",
        verificationStatus: "verified",
        createdAt: cseQ.createdAt,
        updatedAt: cseQ.createdAt,
      };
    }
    return this.db.questions.find((q) => q.id === id) || null;
  }

  async getPassageById(id: string): Promise<Passage | null> {
    this.ensureInitialized();
    return this.db.passages.find((p) => p.id === id) || null;
  }

  async getLessons(topicId?: string): Promise<Lesson[]> {
    this.ensureInitialized();
    if (!topicId) return [...this.db.lessons];
    return this.db.lessons
      .filter((l) => l.topicId === topicId)
      .sort((a, b) => a.order - b.order);
  }

  async getLessonById(id: string): Promise<Lesson | null> {
    this.ensureInitialized();
    return this.db.lessons.find((l) => l.id === id) || null;
  }

  async getFlashcards(filter?: { subjectId?: string; topicId?: string }): Promise<Flashcard[]> {
    this.ensureInitialized();
    let result = [...this.db.flashcards];
    if (filter?.subjectId) {
      result = result.filter((f) => f.subjectId === filter.subjectId);
    }
    if (filter?.topicId) {
      result = result.filter((f) => f.topicId === filter.topicId);
    }
    return result;
  }

  async saveQuizAttempt(attempt: QuizAttempt): Promise<QuizAttempt> {
    this.ensureInitialized();
    const idx = this.db.attempts.findIndex((a) => a.id === attempt.id);
    if (idx >= 0) this.db.attempts[idx] = attempt;
    else this.db.attempts.push(attempt);
    this.saveDb();
    return attempt;
  }

  async getQuizAttempt(id: string): Promise<QuizAttempt | null> {
    this.ensureInitialized();
    return this.db.attempts.find((a) => a.id === id) || null;
  }

  async getUserAttempts(userId: string): Promise<QuizAttempt[]> {
    this.ensureInitialized();
    return this.db.attempts
      .filter((a) => a.userId === userId)
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
  }

  async getTopicStats(userId: string): Promise<TopicStat[]> {
    this.ensureInitialized();
    return this.db.topicStats.filter((s) => s.userId === userId);
  }

  async updateTopicStat(stat: TopicStat): Promise<void> {
    this.ensureInitialized();
    const idx = this.db.topicStats.findIndex(
      (s) => s.userId === stat.userId && s.topicId === stat.topicId
    );
    if (idx >= 0) this.db.topicStats[idx] = stat;
    else this.db.topicStats.push(stat);
    this.saveDb();
  }

  async getMistakeVault(
    userId: string,
    filter?: { status?: "active" | "graduated" }
  ): Promise<MistakeEntry[]> {
    this.ensureInitialized();
    let result = this.db.mistakeVault.filter((m) => m.userId === userId);
    if (filter?.status) {
      result = result.filter((m) => m.status === filter.status);
    }
    return result;
  }

  async recordMistake(entry: MistakeEntry): Promise<void> {
    this.ensureInitialized();
    const idx = this.db.mistakeVault.findIndex(
      (m) => m.userId === entry.userId && m.questionId === entry.questionId
    );
    if (idx >= 0) {
      this.db.mistakeVault[idx].failureCount += 1;
      this.db.mistakeVault[idx].consecutiveCorrect = 0;
      this.db.mistakeVault[idx].status = "active";
      this.db.mistakeVault[idx].lastAttemptedAt = entry.lastAttemptedAt;
    } else {
      this.db.mistakeVault.push(entry);
    }
    this.saveDb();
  }

  async updateMistake(entry: MistakeEntry): Promise<void> {
    this.ensureInitialized();
    const idx = this.db.mistakeVault.findIndex((m) => m.id === entry.id);
    if (idx >= 0) {
      this.db.mistakeVault[idx] = entry;
      this.saveDb();
    }
  }

  async getFlashcardProgress(userId: string): Promise<FlashcardProgress[]> {
    this.ensureInitialized();
    return this.db.flashcardProgress.filter((p) => p.userId === userId);
  }

  async updateFlashcardProgress(progress: FlashcardProgress): Promise<void> {
    this.ensureInitialized();
    const idx = this.db.flashcardProgress.findIndex(
      (p) => p.userId === progress.userId && p.cardId === progress.cardId
    );
    if (idx >= 0) this.db.flashcardProgress[idx] = progress;
    else this.db.flashcardProgress.push(progress);
    this.saveDb();
  }
}

export const cseRepository = new MemoryCseRepository();
