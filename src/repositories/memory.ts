import fs from "fs";
import path from "path";
import { ICseRepository } from "./interface";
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
  private db: DatabaseSchema = DEFAULT_DB;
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
        this.db = JSON.parse(raw);
      } else {
        this.saveDb();
      }
    } catch (err) {
      console.warn("Failed to read .data/cse-db.json, using in-memory state:", err);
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
    } catch (err) {
      console.warn("Failed to write to .data/cse-db.json:", err);
    }
  }

  public seedDatabase(data: Partial<DatabaseSchema>) {
    this.ensureInitialized();
    this.db = {
      ...this.db,
      ...data,
      // Merge unique collections if already present
      subjects: data.subjects || this.db.subjects,
      topics: data.topics || this.db.topics,
      contentSets: data.contentSets || this.db.contentSets,
      questions: data.questions || this.db.questions,
      passages: data.passages || this.db.passages,
      lessons: data.lessons || this.db.lessons,
      flashcards: data.flashcards || this.db.flashcards,
    };
    this.saveDb();
  }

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
    let result = [...this.db.questions];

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
    return this.db.questions.find((q) => q.id === id) || null;
  }

  async getPassageById(id: string): Promise<Passage | null> {
    this.ensureInitialized();
    return this.db.passages.find((p) => p.id === id) || null;
  }

  async getLessons(topicId?: string): Promise<Lesson[]> {
    this.ensureInitialized();
    if (!topicId) return [...this.db.lessons];
    return this.db.lessons.filter((l) => l.topicId === topicId).sort((a, b) => a.order - b.order);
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
    if (idx >= 0) {
      this.db.attempts[idx] = attempt;
    } else {
      this.db.attempts.push(attempt);
    }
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
    if (idx >= 0) {
      this.db.topicStats[idx] = stat;
    } else {
      this.db.topicStats.push(stat);
    }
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
    if (idx >= 0) {
      this.db.flashcardProgress[idx] = progress;
    } else {
      this.db.flashcardProgress.push(progress);
    }
    this.saveDb();
  }
}

// Singleton instance for in-app repository usage
export const cseRepository = new MemoryCseRepository();
