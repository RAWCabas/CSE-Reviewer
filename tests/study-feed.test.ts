import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getRepository } from "@/repositories";
import { studyFeedService } from "@/services/study-feed-service";
import { aiGenerationService } from "@/services/ai-generation-service";

describe("Step 8 — Study Feed (reel-style reviewer, Section 6 & 13)", () => {
  it("serves randomized unseen-first cards, orders 'again' cards ahead of 'seen' cards, and excludes already-loaded card IDs on prefetch", async () => {
    const repo = getRepository();
    const userId = `learner_feed_${Date.now()}`;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    // Seed 5 live verbal feed cards covering all 5 Section 6 card kinds
    const cards = [
      {
        cardId: `feed_${userId}_1`,
        category: "verbal" as const,
        topic: "Vocabulary",
        kind: "word_of_the_day" as const,
        title: "Word of the Day: Equanimity",
        body: "Equanimity means mental calmness and composure, especially in a difficult situation.",
        sourceChunkId: "res_feed#0",
        textHash: `hash_feed_${userId}_1`,
        status: "live" as const,
        reportCount: 0,
        createdAt: nowIso,
      },
      {
        cardId: `feed_${userId}_2`,
        category: "verbal" as const,
        topic: "Grammar",
        kind: "quick_fact" as const,
        title: "Either/Or Subject-Verb Agreement",
        body: "When subjects are joined by 'either...or' or 'neither...nor', the verb agrees with the nearer subject.",
        sourceChunkId: "res_feed#1",
        textHash: `hash_feed_${userId}_2`,
        status: "live" as const,
        reportCount: 0,
        createdAt: nowIso,
      },
      {
        cardId: `feed_${userId}_3`,
        category: "verbal" as const,
        topic: "Grammar",
        kind: "mini_quiz" as const,
        title: "Quick Check: Collective Nouns",
        body: "Choose the sentence with proper agreement.",
        quiz: {
          stem: "Neither the director nor the employees ___ aware of the schedule change.",
          options: [
            { id: "opt_1", text: "was" },
            { id: "opt_2", text: "were" },
          ],
          correctOptionId: "opt_2",
          explanation: "'Employees' is plural and closer to the verb, so use 'were'.",
        },
        sourceChunkId: "res_feed#2",
        textHash: `hash_feed_${userId}_3`,
        status: "live" as const,
        reportCount: 0,
        createdAt: nowIso,
      },
      {
        cardId: `feed_${userId}_4`,
        category: "verbal" as const,
        topic: "Paragraph Organization",
        kind: "worked_example" as const,
        title: "Finding the Topic Sentence",
        body: "Step 1: Look for the sentence that introduces the main idea without transition words.\nStep 2: Match pronouns in later sentences back to that noun.",
        sourceChunkId: "res_feed#3",
        textHash: `hash_feed_${userId}_4`,
        status: "live" as const,
        reportCount: 0,
        createdAt: nowIso,
      },
      {
        cardId: `feed_${userId}_5`,
        category: "verbal" as const,
        topic: "Prepositions",
        kind: "memory_trick" as const,
        title: "IN vs ON vs AT for Time & Place",
        body: "Remember AT-ON-IN from specific to broad: AT a clock time/corner, ON a day/street, IN a month/city.",
        sourceChunkId: "res_feed#4",
        textHash: `hash_feed_${userId}_5`,
        status: "live" as const,
        reportCount: 0,
        createdAt: nowIso,
      },
    ];

    for (const c of cards) {
      await repo.putCseFeedCard(c);
    }

    // Mark card 1 as "seen" and card 2 as "again" ("Show me again later"); cards 3, 4, 5 are unseen
    await studyFeedService.recordCardAction(
      userId,
      { cardId: `feed_${userId}_1`, action: "got_it" },
      nowMs
    );
    await studyFeedService.recordCardAction(
      userId,
      { cardId: `feed_${userId}_2`, action: "show_again" },
      nowMs
    );

    const batch = await studyFeedService.getFeedBatch(
      userId,
      { tab: "verbal", limit: 10 },
      nowMs
    );

    const ourCards = batch.cards.filter((c) =>
      c.cardId.startsWith(`feed_${userId}_`)
    );
    expect(ourCards.length).toBe(5);

    // Unseen cards (3, 4, 5) come before "again" card (2), which comes before "seen" card (1)
    const idxUnseenMax = Math.max(
      ourCards.findIndex((c) => c.cardId === `feed_${userId}_3`),
      ourCards.findIndex((c) => c.cardId === `feed_${userId}_4`),
      ourCards.findIndex((c) => c.cardId === `feed_${userId}_5`)
    );
    const idxAgain = ourCards.findIndex((c) => c.cardId === `feed_${userId}_2`);
    const idxSeen = ourCards.findIndex((c) => c.cardId === `feed_${userId}_1`);

    expect(idxUnseenMax).toBeLessThan(idxAgain);
    expect(idxAgain).toBeLessThan(idxSeen);

    // Background prefetch with excludeCardIds omits already-loaded cards
    const prefetched = await studyFeedService.getFeedBatch(
      userId,
      {
        tab: "verbal",
        limit: 5,
        excludeCardIds: [
          `feed_${userId}_3`,
          `feed_${userId}_4`,
          `feed_${userId}_5`,
        ],
      },
      nowMs
    );
    const prefetchedIds = prefetched.cards.map((c) => c.cardId);
    expect(prefetchedIds).not.toContain(`feed_${userId}_3`);
    expect(prefetchedIds).toContain(`feed_${userId}_2`);
  });

  it("saves and unsaves cards into the Saved list, updates Today count and streakDays, and pulls reported cards after 2 learner reports", async () => {
    const repo = getRepository();
    const userId = `learner_feed_save_${Date.now()}`;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const cardId = `feed_save_${userId}`;

    await repo.putCseFeedCard({
      cardId,
      category: "general_info",
      topic: "RA 6713",
      kind: "quick_fact",
      title: "15 Working Days Response Rule",
      body: "Under RA 6713 Section 5(a), public officials and employees must respond to letters and telegrams sent by the public within 15 working days from receipt.",
      sourceChunkId: "res_ra6713#0",
      textHash: `hash_${cardId}`,
      status: "live",
      reportCount: 0,
      createdAt: nowIso,
    });

    // Save the card
    const saveRes = await studyFeedService.recordCardAction(
      userId,
      { cardId, action: "save" },
      nowMs
    );
    expect(saveRes.progress.state).toBe("saved");
    expect(saveRes.todayCount).toBe(1);
    expect(saveRes.dailyGoal).toBe(15);
    expect(saveRes.streakDays).toBeGreaterThanOrEqual(1);

    const afterSaveBatch = await studyFeedService.getFeedBatch(
      userId,
      { tab: "for_you", limit: 10 },
      nowMs
    );
    expect(afterSaveBatch.savedCards.some((c) => c.cardId === cardId)).toBe(
      true
    );

    // Unsave the card
    const unsaveRes = await studyFeedService.recordCardAction(
      userId,
      { cardId, action: "unsave" },
      nowMs
    );
    expect(unsaveRes.progress.state).toBe("seen");

    const afterUnsaveBatch = await studyFeedService.getFeedBatch(
      userId,
      { tab: "for_you", limit: 10 },
      nowMs
    );
    expect(afterUnsaveBatch.savedCards.some((c) => c.cardId === cardId)).toBe(
      false
    );

    // Two learner reports pull the card from live feed into held ("Needs checking")
    await aiGenerationService.reportItem({
      itemType: "feed_card",
      itemId: cardId,
      reason: "Typo in card",
    });
    const rep2 = await aiGenerationService.reportItem({
      itemType: "feed_card",
      itemId: cardId,
      reason: "Confusing wording",
    });
    expect(rep2.status).toBe("held");

    const afterHeldBatch = await studyFeedService.getFeedBatch(
      userId,
      { tab: "general_info", limit: 20 },
      nowMs
    );
    expect(afterHeldBatch.cards.some((c) => c.cardId === cardId)).toBe(false);
  });

  it("includes all Section 6 UI requirements and empty states in src/app/feed/page.tsx", () => {
    const pageSource = fs.readFileSync(
      path.join(process.cwd(), "src/app/feed/page.tsx"),
      "utf8"
    );

    // Subject tabs
    expect(pageSource).toContain("For You");
    expect(pageSource).toContain("Verbal");
    expect(pageSource).toContain("Analytical");
    expect(pageSource).toContain("Numerical");
    expect(pageSource).toContain("General Information");

    // Actions on every card
    expect(pageSource).toContain("Got it");
    expect(pageSource).toContain("Show me again later");
    expect(pageSource).toContain("Quiz me on this");
    expect(pageSource).toContain("Report a problem");
    expect(pageSource).toContain("Saved");

    // Empty states for learner and admin
    expect(pageSource).toContain(
      "No cards here yet. Your teacher is still adding study files."
    );
    expect(pageSource).toContain("Upload your first file to create cards.");
  });
});
