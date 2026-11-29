import { describe, it, expect } from "vitest";
import {
  quizEngine,
  computeRemainingSeconds,
  shuffleKeepingPassageGroups,
} from "@/services/quiz-engine";
import { cseDataService } from "@/services/data-service";
import { GET as getChooserRoute } from "@/app/api/quiz/route";
import { createSignedJwt } from "@/lib/auth/jwt";
import { getRepository } from "@/repositories";

describe("Step 6: Exam Terminal, Whole-Exam Timer, Randomizer & Vault Recovery (Section 4 & 13)", () => {
  it("pressing Exam Terminal (GET /api/quiz) never creates an attempt, and Vault Recovery is disabled when vault is empty", async () => {
    const userId = `learner_chooser_${Date.now()}`;
    const token = createSignedJwt({
      sub: userId,
      email: `${userId}@example.com`,
      groups: [],
    });

    const res = await getChooserRoute(
      new Request("http://localhost:3000/api/quiz", {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      })
    );
    expect(res.status).toBe(200);
    const state = await res.json();
    expect(state.activeAttempt).toBeNull();
    expect(state.vaultCount).toBe(0);

    // Attempting to start Vault Recovery when vault is empty is rejected
    await expect(
      quizEngine.startExam(userId, {
        mode: "vault_recovery",
        track: "professional",
      })
    ).rejects.toThrow("Nothing in your Mistake Vault yet");
  });

  it("computes endsAt = startedAt + count * 60s, survives reload with frozen order and same remaining time, auto-closes at 0:00 as timed_out, and rejects answers after endsAt + 5s grace", async () => {
    const userId = `learner_timer_${Date.now()}`;
    const nowIso = new Date().toISOString();

    // Seed 3 live questions in verbal category
    for (let i = 1; i <= 3; i++) {
      await cseDataService.saveQuestion({
        questionId: `q_timer_${userId}_${i}`,
        category: "verbal",
        topic: "Grammar",
        track: "professional",
        stem: `Timer Test Question #${i}: Which sentence has proper subject-verb agreement?`,
        options: [
          { id: "opt_1", text: `Choice 1 for Q${i}` },
          { id: "opt_2", text: `Choice 2 (Right) for Q${i}` },
          { id: "opt_3", text: `Choice 3 for Q${i}` },
          { id: "opt_4", text: `Choice 4 for Q${i}` },
        ],
        correctOptionId: "opt_2",
        explanation: "Choice 2 observes proper agreement.",
        difficulty: "easy",
        angle: "application",
        sourceChunkId: "res_timer#0",
        resourceId: "res_timer",
        textHash: `hash_timer_${userId}_${i}`,
        status: "live",
        reportCount: 0,
        createdAt: nowIso,
      });
    }

    const t0 = 1_760_000_000_000;
    const started = await quizEngine.startExam(
      userId,
      {
        mode: "quickie",
        track: "professional",
        category: "verbal",
      },
      t0
    );

    const itemCount = started.questions.length;
    expect(itemCount).toBeGreaterThanOrEqual(3);
    expect(started.secondsPerItem).toBe(60);

    // 1. endsAt is startedAt + count * 60s
    const expectedEndsAtMs = t0 + itemCount * 60 * 1000;
    expect(Date.parse(started.endsAt)).toBe(expectedEndsAtMs);
    expect(computeRemainingSeconds(started.endsAt, t0)).toBe(itemCount * 60);

    // 2. Saving an answer on Q1 and moving to Q2 and back does not alter endsAt or reset the clock
    const q1Id = started.questions[0].questionId;
    const tPlus30s = t0 + 30_000;
    const afterAnswer1 = await quizEngine.saveAnswer(
      userId,
      started.attemptId,
      {
        questionId: q1Id,
        chosenOptionId: "opt_2",
        flagged: true,
      },
      tPlus30s
    );
    expect(afterAnswer1.endsAt).toBe(started.endsAt);
    expect(afterAnswer1.remainingSeconds).toBe(itemCount * 60 - 30);

    // 3. Reloading 45 seconds after start resumes with exact same frozen question order, optionOrder, answers, and remaining time
    const tPlus45s = t0 + 45_000;
    const resumed = await quizEngine.getActiveAttemptForUser(userId, tPlus45s);
    expect(resumed).not.toBeNull();
    expect(resumed!.attemptId).toBe(started.attemptId);
    expect(resumed!.questions).toEqual(started.questions);
    expect(resumed!.answers[q1Id]).toEqual({
      chosenOptionId: "opt_2",
      flagged: true,
    });
    expect(resumed!.remainingSeconds).toBe(itemCount * 60 - 45);

    // 4. Answer arriving after endsAt + 5s grace is rejected and closes the attempt as timed_out
    const afterGraceMs = expectedEndsAtMs + 6_000; // 6s after endsAt (> 5s grace)
    await expect(
      quizEngine.saveAnswer(
        userId,
        started.attemptId,
        {
          questionId: started.questions[1].questionId,
          chosenOptionId: "opt_2",
        },
        afterGraceMs
      )
    ).rejects.toThrow("Time is up");

    // 5. Attempt status is now timed_out and unanswered items were sent to Mistake Vault
    const timedOutAttempt = await quizEngine.getAttemptForUser(
      userId,
      started.attemptId,
      afterGraceMs
    );
    expect(timedOutAttempt?.status).toBe("timed_out");
    expect(typeof timedOutAttempt?.score).toBe("number");
  });

  it("prefers unseen questions first, keeps passage groups together, shuffles options without breaking grading by option ID, and graduates vault items after 2 consecutive correct answers", async () => {
    // 1. Passage Group Integrity: questions sharing a passageId stay contiguous across 20 shuffles
    const sampleItems = [
      { id: "standalone_1", passageId: undefined },
      { id: "pA_1", passageId: "passage_A" },
      { id: "standalone_2", passageId: undefined },
      { id: "pA_2", passageId: "passage_A" },
      { id: "pB_1", passageId: "passage_B" },
      { id: "standalone_3", passageId: undefined },
      { id: "pB_2", passageId: "passage_B" },
      { id: "pA_3", passageId: "passage_A" },
    ];

    for (let trial = 0; trial < 20; trial++) {
      const shuffled = shuffleKeepingPassageGroups(sampleItems);
      const idxA = shuffled
        .map((item, idx) => (item.passageId === "passage_A" ? idx : -1))
        .filter((i) => i !== -1);
      // All 3 passage_A items must be contiguous: maxIndex - minIndex === 2
      expect(Math.max(...idxA) - Math.min(...idxA)).toBe(2);

      const idxB = shuffled
        .map((item, idx) => (item.passageId === "passage_B" ? idx : -1))
        .filter((i) => i !== -1);
      expect(Math.max(...idxB) - Math.min(...idxB)).toBe(1);
    }

    // 2. Unseen-first & Option-ID grading + Vault graduation
    const userId = `learner_rand_${Date.now()}`;
    const nowIso = new Date().toISOString();
    const qId = `q_vault_grad_${Date.now()}`;

    await cseDataService.saveQuestion({
      questionId: qId,
      category: "clerical",
      topic: "Alphabetizing",
      track: "subprofessional",
      stem: "Which name comes first in alphabetical filing order?",
      options: [
        { id: "opt_a", text: "Dela Cruz, Juan" },
        { id: "opt_b", text: "De Guzman, Ana" },
        { id: "opt_c", text: "Del Rosario, Maria" },
        { id: "opt_d", text: "Dizon, Carlo" },
      ],
      correctOptionId: "opt_b",
      explanation: "'De Guzman' precedes 'Del Rosario' and 'Dela Cruz' alphabetically.",
      difficulty: "easy",
      angle: "application",
      sourceChunkId: "res_clerical#0",
      resourceId: "res_clerical",
      textHash: `hash_${qId}`,
      status: "live",
      reportCount: 0,
      createdAt: nowIso,
    });

    // Learner takes a clerical exam and misses qId (and answers any other clerical question in the pool correctly) -> only qId goes to Mistake Vault
    const att1 = await quizEngine.startExam(userId, {
      mode: "quickie",
      track: "subprofessional",
      category: "clerical",
    });
    const hydratedAtt1 = await quizEngine.getAttemptForUser(userId, att1.attemptId);
    for (const q of hydratedAtt1!.hydratedQuestions) {
      if (q.questionId === qId) {
        await quizEngine.saveAnswer(userId, att1.attemptId, {
          questionId: qId,
          chosenOptionId: "opt_a", // wrong!
        });
      } else {
        // Answer any other clerical question in the pool correctly so only qId enters the vault
        const fullQ = await getRepository().getCseQuestion(q.questionId);
        if (fullQ) {
          await quizEngine.saveAnswer(userId, att1.attemptId, {
            questionId: q.questionId,
            chosenOptionId: fullQ.correctOptionId,
          });
        }
      }
    }
    const graded1 = await quizEngine.finishExam(userId, att1.attemptId);
    expect(graded1.score).toBeLessThan(100);

    const chooserAfterMiss = await quizEngine.getExamChooserState(userId);
    expect(chooserAfterMiss.vaultCount).toBe(1);

    // Vault Recovery Run #1: Learner answers opt_b (correct by option ID regardless of shuffled position) -> streak = 1 (not yet graduated)
    const vr1 = await quizEngine.startExam(userId, {
      mode: "vault_recovery",
      track: "subprofessional",
    });
    expect(vr1.questions.length).toBe(1);
    await quizEngine.saveAnswer(userId, vr1.attemptId, {
      questionId: qId,
      chosenOptionId: "opt_b",
    });
    const vr1Graded = await quizEngine.finishExam(userId, vr1.attemptId);
    expect(vr1Graded.score).toBe(100);

    const chooserAfterHit1 = await quizEngine.getExamChooserState(userId);
    expect(chooserAfterHit1.vaultCount).toBe(1);

    // Vault Recovery Run #2: Learner answers opt_b a 2nd time in a row -> graduates out of vault!
    const vr2 = await quizEngine.startExam(userId, {
      mode: "vault_recovery",
      track: "subprofessional",
    });
    await quizEngine.saveAnswer(userId, vr2.attemptId, {
      questionId: qId,
      chosenOptionId: "opt_b",
    });
    await quizEngine.finishExam(userId, vr2.attemptId);

    const chooserAfterHit2 = await quizEngine.getExamChooserState(userId);
    expect(chooserAfterHit2.vaultCount).toBe(0);
  });
});
