import { getRepository } from "@/repositories";
import { DEFAULT_DAILY_GOAL } from "@/lib/config";
import { AppError } from "@/lib/errors";
import {
  Category,
  CseFeedCard,
  CseFeedProgress,
  FeedActionTypeSchema,
  FeedState,
  FeedTab,
  FeedTabSchema,
  RecordFeedActionInputSchema,
} from "@/lib/schemas/schema";

const ALL_CATEGORIES: Category[] = [
  "verbal",
  "analytical",
  "numerical",
  "general_info",
  "clerical",
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function formatUtcDateString(nowMs: number = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export interface HydratedFeedCard extends CseFeedCard {
  saved: boolean;
  progressState: FeedState | null;
}

export interface StudyFeedBatchResult {
  tab: FeedTab;
  cards: HydratedFeedCard[];
  savedCards: HydratedFeedCard[];
  todayCount: number;
  dailyGoal: number;
  streakDays: number;
  totalLiveCount: number;
  unseenRemaining: number;
}

export class StudyFeedService {
  private get repo() {
    return getRepository();
  }

  /**
   * Loads all `live` feed cards across one category or all categories ("for_you").
   */
  private async listLiveFeedCards(tab: FeedTab): Promise<CseFeedCard[]> {
    if (tab === "for_you") {
      const lists = await Promise.all(
        ALL_CATEGORIES.map((cat) =>
          this.repo.listCseFeedCardsByCategoryStatus(cat, "live")
        )
      );
      return lists.flat();
    }
    return this.repo.listCseFeedCardsByCategoryStatus(tab, "live");
  }

  /**
   * Computes how many cards the learner has interacted with today (`updatedAt` on today's YYYY-MM-DD)
   * and returns the learner's current dailyGoal and streakDays.
   */
  private async getUserFeedStats(
    userId: string,
    allProgress: CseFeedProgress[],
    nowMs: number = Date.now()
  ): Promise<{ todayCount: number; dailyGoal: number; streakDays: number }> {
    const todayStr = formatUtcDateString(nowMs);
    const todayCount = allProgress.filter(
      (p) => p.updatedAt.slice(0, 10) === todayStr
    ).length;

    const user = await this.repo.getUser(userId);
    const dailyGoal = user?.dailyGoal ?? DEFAULT_DAILY_GOAL;
    const streakDays = user?.streakDays ?? (todayCount > 0 ? 1 : 0);

    return { todayCount, dailyGoal, streakDays };
  }

  /**
   * Updates the learner's daily streak in `cse-users` when they study a card today.
   */
  private async touchUserStreak(
    userId: string,
    nowMs: number = Date.now()
  ): Promise<void> {
    const todayStr = formatUtcDateString(nowMs);
    const yesterdayStr = formatUtcDateString(nowMs - 24 * 60 * 60 * 1000);
    const existing = await this.repo.getUser(userId);

    if (!existing) {
      await this.repo.putUser({
        userId,
        displayName: "Learner",
        track: "professional",
        dailyGoal: DEFAULT_DAILY_GOAL,
        streakDays: 1,
        lastActiveDate: todayStr,
        createdAt: new Date(nowMs).toISOString(),
      });
      return;
    }

    if (existing.lastActiveDate === todayStr) {
      if (existing.streakDays === 0) {
        await this.repo.putUser({
          ...existing,
          streakDays: 1,
        });
      }
      return;
    }

    const nextStreak =
      existing.lastActiveDate === yesterdayStr
        ? existing.streakDays + 1
        : 1;

    await this.repo.putUser({
      ...existing,
      streakDays: nextStreak,
      lastActiveDate: todayStr,
    });
  }

  /**
   * Returns a randomized batch of Study Feed cards (Section 6):
   * - Prefers unseen cards first (`!progressByCardId.has(card.cardId)`).
   * - Then cards marked `"again"` (`"Show me again later"`).
   * - Finally already-seen cards (`"seen"` or `"saved"`) only when unseen and `"again"` cards run out.
   * - Excludes any `cardIds` already loaded on the client (`excludeCardIds`) when prefetching the next batch.
   */
  async getFeedBatch(
    userId: string,
    rawInput?: {
      tab?: unknown;
      limit?: number;
      excludeCardIds?: string[];
    },
    nowMs: number = Date.now()
  ): Promise<StudyFeedBatchResult> {
    const tab = FeedTabSchema.parse(rawInput?.tab ?? "for_you");
    const limit = Math.max(1, Math.min(30, Math.floor(rawInput?.limit ?? 10)));
    const excludeSet = new Set(rawInput?.excludeCardIds ?? []);

    const [liveTabCards, allLiveCards, allProgress] = await Promise.all([
      this.listLiveFeedCards(tab),
      tab === "for_you"
        ? Promise.resolve<CseFeedCard[] | null>(null)
        : this.listLiveFeedCards("for_you"),
      this.repo.getCseFeedProgress(userId),
    ]);

    const allCardsAcrossCategories = allLiveCards ?? liveTabCards;
    const progressByCardId = new Map<string, CseFeedProgress>(
      allProgress.map((p) => [p.cardId, p])
    );

    const hydrate = (c: CseFeedCard): HydratedFeedCard => {
      const prog = progressByCardId.get(c.cardId);
      return {
        ...c,
        saved: prog?.state === "saved",
        progressState: prog?.state ?? null,
      };
    };

    const candidateCards = liveTabCards.filter(
      (c) => !excludeSet.has(c.cardId)
    );

    const unseen: CseFeedCard[] = [];
    const again: CseFeedCard[] = [];
    const seenOrSaved: CseFeedCard[] = [];

    for (const card of candidateCards) {
      const prog = progressByCardId.get(card.cardId);
      if (!prog) {
        unseen.push(card);
      } else if (prog.state === "again") {
        again.push(card);
      } else {
        seenOrSaved.push(card);
      }
    }

    const ordered = [
      ...shuffleArray(unseen),
      ...shuffleArray(again),
      ...shuffleArray(seenOrSaved),
    ];

    const selected = ordered.slice(0, limit).map(hydrate);

    // Saved list inside the page (Section 6)
    const savedCards = allCardsAcrossCategories
      .filter((c) => progressByCardId.get(c.cardId)?.state === "saved")
      .map(hydrate);

    const { todayCount, dailyGoal, streakDays } = await this.getUserFeedStats(
      userId,
      allProgress,
      nowMs
    );

    const totalUnseenInTab = liveTabCards.filter(
      (c) => !progressByCardId.has(c.cardId)
    ).length;

    return {
      tab,
      cards: selected,
      savedCards,
      todayCount,
      dailyGoal,
      streakDays,
      totalLiveCount: liveTabCards.length,
      unseenRemaining: totalUnseenInTab,
    };
  }

  /**
   * Records a learner's action on a Study Feed card (Section 6):
   * - `got_it` -> state = `"seen"` (unless currently `"saved"`, which stays `"saved"`)
   * - `show_again` -> state = `"again"` ("Show me again later" brings the card back sooner)
   * - `save` -> state = `"saved"` (adds to Saved list)
   * - `unsave` -> state = `"seen"` (removes from Saved list)
   */
  async recordCardAction(
    userId: string,
    rawInput: unknown,
    nowMs: number = Date.now()
  ): Promise<{
    progress: CseFeedProgress;
    todayCount: number;
    dailyGoal: number;
    streakDays: number;
  }> {
    const { cardId, action } = RecordFeedActionInputSchema.parse(rawInput);
    const validAction = FeedActionTypeSchema.parse(action);

    const card = await this.repo.getCseFeedCard(cardId);
    if (!card || card.status !== "live") {
      throw AppError.notFound("This study card is no longer available.");
    }

    const allProgress = await this.repo.getCseFeedProgress(userId);
    const existing = allProgress.find((p) => p.cardId === cardId);

    let nextState: FeedState = "seen";
    if (validAction === "save") {
      nextState = "saved";
    } else if (validAction === "unsave") {
      nextState = "seen";
    } else if (validAction === "show_again") {
      nextState = "again";
    } else if (validAction === "got_it") {
      nextState = existing?.state === "saved" ? "saved" : "seen";
    }

    const nowIso = new Date(nowMs).toISOString();
    const progress = await this.repo.putCseFeedProgress({
      userId,
      cardId,
      state: nextState,
      updatedAt: nowIso,
    });

    await this.touchUserStreak(userId, nowMs);

    const updatedProgress = await this.repo.getCseFeedProgress(userId);
    const stats = await this.getUserFeedStats(userId, updatedProgress, nowMs);

    return {
      progress,
      ...stats,
    };
  }
}

export const studyFeedService = new StudyFeedService();
