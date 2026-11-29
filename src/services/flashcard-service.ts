import { getRepository } from "@/repositories";
import { NEW_FLASHCARDS_PER_SUBJECT_PER_DAY } from "@/lib/config";
import { AppError } from "@/lib/errors";
import {
  Category,
  CategorySchema,
  CseFlashcard,
  CseFlashcardProgress,
  FlashcardRating,
  RateFlashcardInputSchema,
} from "@/lib/schemas/schema";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Computes the next box (1..5) and dueAt timestamp for a flashcard rating (Section 5):
 * - New card starts in box 1.
 * - "knew_it" ("I knew it"): move up one box (max 5).
 * - "almost" ("Almost"): stay in the same box.
 * - "not_yet" ("Not yet"): back to box 1.
 * - Time until card comes back:
 *   box 1 -> same day (nowMs)
 *   box 2 -> 1 day
 *   box 3 -> 3 days
 *   box 4 -> 7 days
 *   box 5 -> 14 days
 */
export function computeNextFlashcardSchedule(
  currentBox: number,
  rating: FlashcardRating,
  nowMs: number = Date.now()
): { box: number; dueAt: string } {
  const clampedCurrent = Math.max(1, Math.min(5, Math.floor(currentBox || 1)));

  let nextBox = clampedCurrent;
  if (rating === "knew_it") {
    nextBox = Math.min(5, clampedCurrent + 1);
  } else if (rating === "almost") {
    nextBox = clampedCurrent;
  } else if (rating === "not_yet") {
    nextBox = 1;
  }

  const daysOffsetMap: Record<number, number> = {
    1: 0, // same day (later in the session)
    2: 1, // 1 day
    3: 3, // 3 days
    4: 7, // 7 days
    5: 14, // 14 days
  };

  const offsetDays = daysOffsetMap[nextBox] ?? 0;
  const dueAt = new Date(nowMs + offsetDays * DAY_MS).toISOString();

  return { box: nextBox, dueAt };
}

export interface SubjectFlashcardSummary {
  category: Category;
  title: string;
  dueTodayCount: number;
  cards: CseFlashcard[];
}

const SUBJECT_LIST: Array<{ category: Category; title: string }> = [
  { category: "verbal", title: "Verbal Ability" },
  { category: "analytical", title: "Analytical Ability" },
  { category: "numerical", title: "Numerical Ability" },
  { category: "general_info", title: "General Information" },
  { category: "clerical", title: "Clerical Operations" },
];

function mapLegacySubjectToCategory(subjectId?: string): Category {
  if (subjectId === "verbal") return "verbal";
  if (subjectId === "analytical") return "analytical";
  if (subjectId === "numerical") return "numerical";
  if (subjectId === "clerical") return "clerical";
  return "general_info";
}

export class FlashcardService {
  private get repo() {
    return getRepository();
  }

  /**
   * Loads all live flashcards for a category from `cse-flashcards` (bridging any existing flashcards in `.data/cse-db.json`).
   */
  private async getLiveCardsForCategory(
    category: Category
  ): Promise<CseFlashcard[]> {
    const cseCards = await this.repo.listCseFlashcardsByCategoryStatus(
      category,
      "live"
    );
    const legacyCards = await this.repo.getFlashcards();

    const seenIds = new Set(cseCards.map((c) => c.cardId));
    const result: CseFlashcard[] = [...cseCards];

    for (const lc of legacyCards) {
      if (seenIds.has(lc.id)) continue;
      const mappedCategory = mapLegacySubjectToCategory(lc.subjectId);
      if (mappedCategory !== category) continue;

      result.push({
        cardId: lc.id,
        category: mappedCategory,
        topic: lc.category || lc.topicId || "Core",
        front: lc.front,
        back: lc.mnemonic ? `${lc.back}\n\nTip: ${lc.mnemonic}` : lc.back,
        sourceChunkId: "res_default#0",
        textHash: `hash_${lc.id}`,
        status: "live",
        createdAt: lc.createdAt,
      });
    }

    return result;
  }

  /**
   * Computes "Cards to review today" for a single category (Section 5):
   * - Cards with existing progress where `dueAt <= nowIso`
   * - PLUS up to 10 new cards (NEW_FLASHCARDS_PER_SUBJECT_PER_DAY = 10) per subject per day
   */
  async getTodayQueueForCategory(
    userId: string,
    rawCategory: unknown,
    nowMs: number = Date.now()
  ): Promise<CseFlashcard[]> {
    const category = CategorySchema.parse(rawCategory);
    const nowIso = new Date(nowMs).toISOString();

    const liveCards = await this.getLiveCardsForCategory(category);
    if (liveCards.length === 0) return [];

    const allUserProgress = await this.repo.getCseFlashcardProgress(userId);
    const progressByCardId = new Map<string, CseFlashcardProgress>(
      allUserProgress.map((p) => [p.cardId, p])
    );

    const dueCards: CseFlashcard[] = [];
    const newCards: CseFlashcard[] = [];

    for (const card of liveCards) {
      const prog = progressByCardId.get(card.cardId);
      if (prog) {
        if (prog.dueAt <= nowIso) {
          dueCards.push(card);
        }
      } else {
        newCards.push(card);
      }
    }

    return [
      ...dueCards,
      ...newCards.slice(0, NEW_FLASHCARDS_PER_SUBJECT_PER_DAY),
    ];
  }

  /**
   * Returns one summary entry per subject for the Flashcards overview screen (Section 5).
   */
  async getSubjectsFlashcardOverview(
    userId: string,
    nowMs: number = Date.now()
  ): Promise<SubjectFlashcardSummary[]> {
    const summaries: SubjectFlashcardSummary[] = [];

    for (const subj of SUBJECT_LIST) {
      const cards = await this.getTodayQueueForCategory(
        userId,
        subj.category,
        nowMs
      );
      summaries.push({
        category: subj.category,
        title: subj.title,
        dueTodayCount: cards.length,
        cards,
      });
    }

    return summaries;
  }

  /**
   * Records a learner's rating ("knew_it" | "almost" | "not_yet") on a flashcard
   * and updates its hidden box (1..5) and `dueAt` in `cse-flashcard-progress`.
   */
  async rateCard(
    userId: string,
    rawInput: unknown,
    nowMs: number = Date.now()
  ): Promise<CseFlashcardProgress> {
    const { cardId, rating } = RateFlashcardInputSchema.parse(rawInput);

    const allProgress = await this.repo.getCseFlashcardProgress(userId);
    const existing = allProgress.find((p) => p.cardId === cardId);
    const currentBox = existing ? existing.box : 1;

    const { box, dueAt } = computeNextFlashcardSchedule(
      currentBox,
      rating,
      nowMs
    );

    return this.repo.putCseFlashcardProgress({
      userId,
      cardId,
      box,
      dueAt,
    });
  }
}

export const flashcardService = new FlashcardService();
