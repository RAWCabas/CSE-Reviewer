import { z } from "zod";
import { getRepository } from "@/repositories";
import {
  CseUserSchema,
  CseUser,
  CseResourceSchema,
  CseResource,
  CseChunkSchema,
  CseChunk,
  CseQuestionSchema,
  CseQuestion,
  CsePassageSchema,
  CsePassage,
  CseFlashcardSchema,
  CseFlashcard,
  CseFeedCardSchema,
  CseFeedCard,
  CseAttemptSchema,
  CseAttempt,
  CseSeen,
  CseVaultSchema,
  CseVault,
  CseFlashcardProgressSchema,
  CseFlashcardProgress,
  CseFeedProgressSchema,
  CseFeedProgress,
  CseGenerationJobSchema,
  CseGenerationJob,
  CategorySchema,
  QuestionStatusSchema,
} from "@/lib/schemas/schema";
import { Question } from "@/lib/schemas/content";

const AdminCreateQuestionInputSchema = z.object({
  subjectId: z.string().default("gen_info"),
  topicId: z.string().default("ra_6713"),
  level: z.enum(["professional", "subprofessional", "both"]).default("both"),
  text: z.string().min(1, "Question text is required."),
  options: z.array(z.string().min(1)).length(4, "Four answer choices are required."),
  correctIndex: z.number().int().min(0).max(3).default(0),
  explanation: z.string().optional(),
  trapExplanation: z.string().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
});

const UpdateFlashcardBoxInputSchema = z.object({
  userId: z.string().min(1),
  cardId: z.string().min(1),
  box: z.coerce.number().int().min(1).max(5).default(1),
});

export interface DashboardSubjectStat {
  id: string;
  name: string;
  accuracy: number;
  totalAnswered: number;
  passed: boolean;
}

/**
 * Pure recommendation helper for the "What should I do today?" card (Section 4.1):
 * - If no exam yet -> "Take your first practice exam"
 * - If the Mistake Vault has questions -> "Fix your mistakes"
 * - Otherwise -> "Practice your weakest subject"
 */
export function chooseTodayAction(input: {
  totalAttempts: number;
  activeMistakes: number;
  subjectStats: DashboardSubjectStat[];
}): {
  buttonText:
  | "Take your first practice exam"
  | "Fix your mistakes"
  | "Practice your weakest subject";
  description: string;
  href: string;
} {
  if (input.totalAttempts === 0) {
    return {
      buttonText: "Take your first practice exam",
      description:
        "Start with a 10-question practice exam to see where you stand right now.",
      href: "/quiz",
    };
  }

  if (input.activeMistakes > 0) {
    return {
      buttonText: "Fix your mistakes",
      description: `You have ${input.activeMistakes} ${input.activeMistakes === 1 ? "question" : "questions"
        } waiting in your Mistake Vault. Answer them right twice in a row to clear them.`,
      href: "/vault",
    };
  }

  const sorted = [...input.subjectStats].sort((a, b) => {
    if (a.totalAnswered === 0 && b.totalAnswered > 0) return -1;
    if (b.totalAnswered === 0 && a.totalAnswered > 0) return 1;
    return a.accuracy - b.accuracy;
  });
  const weakest = sorted[0];
  const categoryParam =
    weakest?.id === "gen_info" ? "general_info" : weakest?.id || "verbal";

  return {
    buttonText: "Practice your weakest subject",
    description: weakest
      ? `Focus on ${weakest.name} next to bring your score above the 80% passing mark.`
      : "Take a short practice exam on your weakest subject to keep improving.",
    href: `/quiz?category=${encodeURIComponent(categoryParam)}`,
  };
}

/**
 * Strict Service Layer (Section 0 Rule 4 & Section 15):
 * Pages and API routes must call services, never repositories directly.
 * Services take `unknown` input and validate with Zod schemas themselves.
 */
export class CseDataService {
  private get repo() {
    return getRepository();
  }

  // --- Section 12 Service Methods ---

  async saveUser(rawInput: unknown): Promise<CseUser> {
    const user = CseUserSchema.parse(rawInput);
    return this.repo.putUser(user);
  }

  async getUser(userId: string): Promise<CseUser | null> {
    return this.repo.getUser(z.string().min(1).parse(userId));
  }

  async saveResource(rawInput: unknown): Promise<CseResource> {
    const resource = CseResourceSchema.parse(rawInput);
    return this.repo.putResource(resource);
  }

  async listResources(): Promise<CseResource[]> {
    return this.repo.listResources();
  }

  async removeResource(resourceId: string): Promise<void> {
    const id = z.string().min(1).parse(resourceId);
    await this.repo.removeResourceAndRetireItems(id);
  }

  async saveChunks(rawInput: unknown): Promise<void> {
    const chunks = z.array(CseChunkSchema).parse(rawInput);
    await this.repo.putChunks(chunks);
  }

  async getChunksByResource(resourceId: string): Promise<CseChunk[]> {
    return this.repo.getChunksByResource(z.string().min(1).parse(resourceId));
  }

  async saveQuestion(rawInput: unknown): Promise<CseQuestion> {
    const q = CseQuestionSchema.parse(rawInput);
    return this.repo.putCseQuestion(q);
  }

  async listQuestionsByCategory(rawCategory: unknown, rawStatus: unknown = "live"): Promise<CseQuestion[]> {
    const category = CategorySchema.parse(rawCategory);
    const status = QuestionStatusSchema.parse(rawStatus);
    return this.repo.listCseQuestionsByCategoryStatus(category, status);
  }

  async savePassage(rawInput: unknown): Promise<CsePassage> {
    const passage = CsePassageSchema.parse(rawInput);
    return this.repo.putCsePassage(passage);
  }

  async saveFlashcard(rawInput: unknown): Promise<CseFlashcard> {
    const card = CseFlashcardSchema.parse(rawInput);
    return this.repo.putCseFlashcard(card);
  }

  async saveFeedCard(rawInput: unknown): Promise<CseFeedCard> {
    const card = CseFeedCardSchema.parse(rawInput);
    return this.repo.putCseFeedCard(card);
  }

  async saveAttempt(rawInput: unknown): Promise<CseAttempt> {
    const attempt = CseAttemptSchema.parse(rawInput);
    return this.repo.putCseAttempt(attempt);
  }

  async markSeen(userId: string, questionId: string): Promise<CseSeen> {
    return this.repo.markQuestionSeen(
      z.string().min(1).parse(userId),
      z.string().min(1).parse(questionId),
      new Date().toISOString()
    );
  }

  async saveVaultEntry(rawInput: unknown): Promise<CseVault> {
    const entry = CseVaultSchema.parse(rawInput);
    return this.repo.putCseVaultEntry(entry);
  }

  async saveFlashcardProgress(rawInput: unknown): Promise<CseFlashcardProgress> {
    const progress = CseFlashcardProgressSchema.parse(rawInput);
    return this.repo.putCseFlashcardProgress(progress);
  }

  async saveFeedProgress(rawInput: unknown): Promise<CseFeedProgress> {
    const progress = CseFeedProgressSchema.parse(rawInput);
    return this.repo.putCseFeedProgress(progress);
  }

  async saveGenerationJob(rawInput: unknown): Promise<CseGenerationJob> {
    const job = CseGenerationJobSchema.parse(rawInput);
    return this.repo.putGenerationJob(job);
  }

  async deleteLearnerAccountData(userId: string): Promise<void> {
    const validId = z.string().min(1).parse(userId);
    await this.repo.deleteUserData(validId);
  }

  // --- Application Screen Service Methods ---

  async getDashboardStats(userId: string) {
    const validUserId = z.string().min(1).parse(userId);
    const subjects = await this.repo.getSubjects();
    const legacyAttempts = await this.repo.getUserAttempts(validUserId);
    const cseAttempts = await this.repo.listCseAttemptsByUser(validUserId);
    const mistakeVault = await this.repo.getMistakeVault(validUserId);
    const cseVault = await this.repo.getCseVaultEntries(validUserId);
    const flashcards = await this.repo.getFlashcards();
    const totalQuestions =
      (await this.repo.listAllCseQuestions("live")).length ||
      (await this.repo.getQuestions()).length;

    const finishedCseAttempts = cseAttempts.filter(
      (a) =>
        (a.status === "submitted" || a.status === "timed_out") &&
        typeof a.score === "number"
    );
    const submittedLegacyAttempts = legacyAttempts.filter(
      (a) =>
        a.status === "submitted" &&
        a.score &&
        !finishedCseAttempts.some((ca) => ca.attemptId === a.id)
    );

    const subjectStats = subjects.map((sub) => {
      const catKey = sub.id === "gen_info" ? "general_info" : sub.id;
      let totalQuestionsInSub = 0;
      let totalCorrectInSub = 0;

      for (const ca of finishedCseAttempts) {
        const subBreakdown = ca.perCategory?.find(
          (c) => c.category === catKey
        );
        if (subBreakdown) {
          totalQuestionsInSub += subBreakdown.total;
          totalCorrectInSub += subBreakdown.correct;
        }
      }

      for (const att of submittedLegacyAttempts) {
        const subScore = att.score?.subtestScores.find(
          (s) => s.subjectId === sub.id
        );
        if (subScore) {
          totalQuestionsInSub += subScore.totalItems;
          totalCorrectInSub += subScore.correctItems;
        }
      }

      const accuracy =
        totalQuestionsInSub > 0
          ? Math.round((totalCorrectInSub / totalQuestionsInSub) * 1000) / 10
          : 0;

      return {
        id: sub.id,
        name: sub.name,
        accuracy,
        totalAnswered: totalQuestionsInSub,
        passed: accuracy >= 80.0,
      };
    });

    const graduatedIds = new Set(
      cseVault.filter((v) => v.graduated).map((v) => v.questionId)
    );
    for (const m of mistakeVault) {
      if (m.status === "graduated") graduatedIds.add(m.questionId);
    }

    const activeIds = new Set(
      cseVault.filter((v) => !v.graduated).map((v) => v.questionId)
    );
    for (const m of mistakeVault) {
      if (m.status === "active" && !graduatedIds.has(m.questionId)) {
        activeIds.add(m.questionId);
      }
    }

    const activeMistakes = activeIds.size;
    const graduatedMistakes = graduatedIds.size;

    const allAnswered = subjectStats.reduce((sum, s) => sum + s.totalAnswered, 0);
    const overallAccuracy =
      allAnswered > 0
        ? Math.round(
          (subjectStats.reduce(
            (sum, s) => sum + (s.accuracy * s.totalAnswered) / 100,
            0
          ) /
            allAnswered) *
          1000
        ) / 10
        : 0;

    return {
      userId: validUserId,
      overallAccuracy,
      overallPassed: overallAccuracy >= 80.0,
      totalAttempts:
        finishedCseAttempts.length + submittedLegacyAttempts.length,
      totalQuestionsAvailable: totalQuestions,
      activeMistakes,
      graduatedMistakes,
      totalFlashcards: flashcards.length,
      subjectStats,
    };
  }

  async getFlashcardsForCategory(category?: string | null) {
    const flashcards = await this.repo.getFlashcards();
    return category
      ? flashcards.filter((f) => f.category === category)
      : flashcards;
  }

  async recordFlashcardReview(rawInput: unknown) {
    const { userId, cardId, box } = UpdateFlashcardBoxInputSchema.parse(rawInput);
    const daysMap: Record<number, number> = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 14 };
    const dueAt = new Date(Date.now() + (daysMap[box] ?? 1) * 86400000).toISOString();

    await this.repo.putCseFlashcardProgress({
      userId,
      cardId,
      box,
      dueAt,
    });

    await this.repo.updateFlashcardProgress({
      id: `fcp_${cardId}_${userId}`,
      userId,
      cardId,
      box: Math.min(3, box),
      timesReviewed: 1,
      lastReviewedAt: new Date().toISOString(),
      nextReviewDate: dueAt,
    });
  }

  async getReviewerCodexData() {
    const subjects = await this.repo.getSubjects();
    const lessons = await this.repo.getLessons();
    return { subjects, lessons };
  }

  async getLearnerVaultDetails(userId: string) {
    const validUserId = z.string().min(1).parse(userId);
    const mistakeEntries = await this.repo.getMistakeVault(validUserId);
    const cseVault = await this.repo.getCseVaultEntries(validUserId);

    const graduatedIds = new Set(
      cseVault.filter((v) => v.graduated).map((v) => v.questionId)
    );
    const activeMistakes = mistakeEntries.filter(
      (m) => m.status === "active" && !graduatedIds.has(m.questionId)
    );
    const graduatedMistakes = mistakeEntries.filter(
      (m) => m.status === "graduated" || graduatedIds.has(m.questionId)
    );

    // Include any cseVault entries not in legacy mistakeEntries
    const legacyActiveIds = new Set(activeMistakes.map((m) => m.questionId));
    for (const v of cseVault) {
      if (!v.graduated && !legacyActiveIds.has(v.questionId)) {
        activeMistakes.push({
          id: `vault_${v.userId}_${v.questionId}`,
          userId: v.userId,
          questionId: v.questionId,
          subjectId: "general_info",
          topicId: "core",
          failureCount: 1,
          consecutiveCorrect: v.correctStreak,
          status: "active",
          lastAttemptedAt: v.missedAt,
        });
      }
    }

    const detailedActiveMistakes = await Promise.all(
      activeMistakes.map(async (m) => {
        const legacyQ = await this.repo.getQuestionById(m.questionId);
        if (legacyQ) {
          return { entry: m, question: legacyQ };
        }
        const cseQ = await this.repo.getCseQuestion(m.questionId);
        if (cseQ) {
          return {
            entry: m,
            question: {
              id: cseQ.questionId,
              contentSetId: cseQ.resourceId,
              subjectId: cseQ.category,
              topicId: cseQ.topic,
              level: cseQ.track,
              text: cseQ.stem,
              options: cseQ.options,
              correctOptionId: cseQ.correctOptionId,
              explanation: cseQ.explanation,
              difficulty: cseQ.difficulty,
              status: "approved" as const,
              verificationStatus: "verified" as const,
              createdAt: cseQ.createdAt,
              updatedAt: cseQ.createdAt,
            },
          };
        }
        return { entry: m, question: null };
      })
    );

    return {
      activeMistakes,
      graduatedMistakes,
      detailedActiveMistakes,
    };
  }

  async getAdminQuestionsAndSets() {
    const questions = await this.repo.getQuestions();
    const contentSets = await this.repo.getContentSets();
    return { questions, contentSets };
  }

  async createAdminQuestion(rawInput: unknown): Promise<Question> {
    const parsed = AdminCreateQuestionInputSchema.parse(rawInput);
    const formattedOptions: [
      { id: string; text: string },
      { id: string; text: string },
      { id: string; text: string },
      { id: string; text: string }
    ] = [
        { id: "opt_1", text: parsed.options[0] },
        { id: "opt_2", text: parsed.options[1] },
        { id: "opt_3", text: parsed.options[2] },
        { id: "opt_4", text: parsed.options[3] },
      ];

    const nowIso = new Date().toISOString();
    const category =
      parsed.subjectId === "gen_info"
        ? "general_info"
        : CategorySchema.safeParse(parsed.subjectId).success
          ? (parsed.subjectId as z.infer<typeof CategorySchema>)
          : "general_info";

    const cseQ: CseQuestion = await this.repo.putCseQuestion({
      questionId: "q_custom_" + Date.now(),
      category,
      topic: parsed.topicId,
      track: parsed.level === "subprofessional" ? "subprofessional" : "professional",
      stem: parsed.text,
      options: formattedOptions,
      correctOptionId: formattedOptions[parsed.correctIndex]?.id || "opt_1",
      explanation: parsed.explanation || "Verified Civil Service Exam review item.",
      difficulty: parsed.difficulty,
      angle: "direct",
      sourceChunkId: "admin_manual_chunk",
      resourceId: "cs_evergreen",
      textHash: `hash_${Date.now()}`,
      status: "live",
      reportCount: 0,
      createdAt: nowIso,
    });

    return {
      id: cseQ.questionId,
      contentSetId: cseQ.resourceId,
      subjectId: parsed.subjectId,
      topicId: cseQ.topic,
      level: parsed.level,
      text: cseQ.stem,
      options: cseQ.options,
      correctOptionId: cseQ.correctOptionId,
      explanation: cseQ.explanation,
      trapExplanation: parsed.trapExplanation,
      difficulty: cseQ.difficulty,
      status: "approved",
      verificationStatus: "verified",
      createdAt: cseQ.createdAt,
      updatedAt: cseQ.createdAt,
    };
  }
}

export const cseDataService = new CseDataService();
