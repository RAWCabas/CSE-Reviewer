import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getRepository } from "@/repositories";
import { flashcardService, computeNextFlashcardSchedule } from "@/services/flashcard-service";

describe("Step 7 — Flashcards redo (Leitner hidden behind plain words)", () => {
  it("moves cards through hidden boxes 1..5 and schedules exact dueAt offsets for knew_it, almost, and not_yet", async () => {
    const baseNow = new Date("2026-04-12T10:00:00.000Z").getTime();

    // 1. New card (start in box 1) -> "knew_it" -> box 2 (+1 day)
    const step1 = computeNextFlashcardSchedule(1, "knew_it", baseNow);
    expect(step1.box).toBe(2);
    expect(step1.dueAt).toBe("2026-04-13T10:00:00.000Z");

    // 2. Box 2 -> "almost" -> stays box 2 (+1 day)
    const step2 = computeNextFlashcardSchedule(2, "almost", baseNow);
    expect(step2.box).toBe(2);
    expect(step2.dueAt).toBe("2026-04-13T10:00:00.000Z");

    // 3. Box 2 -> "knew_it" -> box 3 (+3 days)
    const step3 = computeNextFlashcardSchedule(2, "knew_it", baseNow);
    expect(step3.box).toBe(3);
    expect(step3.dueAt).toBe("2026-04-15T10:00:00.000Z");

    // 4. Box 3 -> "knew_it" -> box 4 (+7 days)
    const step4 = computeNextFlashcardSchedule(3, "knew_it", baseNow);
    expect(step4.box).toBe(4);
    expect(step4.dueAt).toBe("2026-04-19T10:00:00.000Z");

    // 5. Box 4 -> "knew_it" -> box 5 (+14 days)
    const step5 = computeNextFlashcardSchedule(4, "knew_it", baseNow);
    expect(step5.box).toBe(5);
    expect(step5.dueAt).toBe("2026-04-26T10:00:00.000Z");

    // 6. Box 5 -> "knew_it" -> capped at box 5 (+14 days)
    const step6 = computeNextFlashcardSchedule(5, "knew_it", baseNow);
    expect(step6.box).toBe(5);
    expect(step6.dueAt).toBe("2026-04-26T10:00:00.000Z");

    // 7. Box 5 -> "not_yet" -> resets to box 1 (+0 days / same day)
    const step7 = computeNextFlashcardSchedule(5, "not_yet", baseNow);
    expect(step7.box).toBe(1);
    expect(step7.dueAt).toBe("2026-04-12T10:00:00.000Z");
  });

  it("builds the today queue from due cards (dueAt <= now) plus up to 10 new cards per subject", async () => {
    const repo = getRepository();
    const userId = `user-fc-test-${Date.now()}`;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const pastIso = new Date(nowMs - 86_400_000).toISOString();
    const futureIso = new Date(nowMs + 3 * 86_400_000).toISOString();

    for (let i = 1; i <= 15; i++) {
      await repo.putCseFlashcard({
        cardId: `fc-verbal-${userId}-${i}`,
        category: "verbal",
        topic: "Vocabulary",
        front: `Front of card ${i}`,
        back: `Back of card ${i}`,
        sourceChunkId: "res_1#0",
        textHash: `hash_fc_verbal_${userId}_${i}`,
        status: "live",
        createdAt: nowIso,
      });
    }

    // Mark card 1 & 2 as due in the past, card 3 as due in the future (3 days out)
    await repo.putCseFlashcardProgress({
      userId,
      cardId: `fc-verbal-${userId}-1`,
      box: 2,
      dueAt: pastIso,
    });
    await repo.putCseFlashcardProgress({
      userId,
      cardId: `fc-verbal-${userId}-2`,
      box: 1,
      dueAt: pastIso,
    });
    await repo.putCseFlashcardProgress({
      userId,
      cardId: `fc-verbal-${userId}-3`,
      box: 3,
      dueAt: futureIso,
    });

    // Remaining 12 cards (4..15) + any legacy seed verbal cards are unseen; only up to 10 new cards should enter today's queue
    const cards = await flashcardService.getTodayQueueForCategory(userId, "verbal", nowMs);
    const queuedIds = cards.map((c) => c.cardId);

    // 2 due cards + 10 new cards = 12 total today
    expect(cards.length).toBe(12);
    expect(queuedIds).toContain(`fc-verbal-${userId}-1`);
    expect(queuedIds).toContain(`fc-verbal-${userId}-2`);
    expect(queuedIds).not.toContain(`fc-verbal-${userId}-3`);
  });

  it("saves flashcard rating via flashcardService.rateCard and removes future cards from today's queue", async () => {
    const repo = getRepository();
    const userId = `user-fc-rate-${Date.now()}`;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const cardId = `fc-clerical-${userId}-1`;

    await repo.putCseFlashcard({
      cardId,
      category: "clerical",
      topic: "Alphabetical Filing",
      front: "Which comes first in alphabetical filing: 'De La Cruz' or 'Dela Cruz'?",
      back: "De La Cruz",
      sourceChunkId: "res_1#0",
      textHash: `hash_${cardId}`,
      status: "live",
      createdAt: nowIso,
    });

    const beforeQueue = await flashcardService.getTodayQueueForCategory(userId, "clerical", nowMs);
    expect(beforeQueue.some((c) => c.cardId === cardId)).toBe(true);

    const saved = await flashcardService.rateCard(
      userId,
      {
        cardId,
        rating: "knew_it",
      },
      nowMs
    );
    expect(saved.box).toBe(2);
    expect(new Date(saved.dueAt).getTime()).toBeGreaterThan(nowMs);

    const afterQueue = await flashcardService.getTodayQueueForCategory(userId, "clerical", nowMs);
    expect(afterQueue.some((c) => c.cardId === cardId)).toBe(false);
  });

  it("does not display banned jargon (Leitner, SRS, Active Recall, Box numbers) in flashcards UI", () => {
    const pageSource = fs.readFileSync(
      path.join(process.cwd(), "src/app/flashcards/page.tsx"),
      "utf8"
    );
    expect(pageSource).not.toMatch(/\bLeitner\b/i);
    expect(pageSource).not.toMatch(/\bSRS\b/);
    expect(pageSource).not.toMatch(/Active Recall/i);
    expect(pageSource).toContain("I knew it");
    expect(pageSource).toContain("Almost");
    expect(pageSource).toContain("Not yet");
    expect(pageSource).toContain("Great job! Come back tomorrow for more");
  });
});
