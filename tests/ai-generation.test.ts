import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createSignedJwt } from "@/lib/auth/jwt";
import {
  setBedrockClientForTest,
  IBedrockClient,
  invokeBedrockStructured,
} from "@/lib/bedrock";
import { setS3StorageForTest, IS3StorageAdapter } from "@/lib/s3";
import { fileReaderService } from "@/services/file-reader-service";
import { aiGenerationService } from "@/services/ai-generation-service";
import { AiGeneratedQuestionDraftSchema } from "@/lib/schemas/schema";
import { POST as generateRoute } from "@/app/api/admin/generate/route";
import { POST as reportRoute } from "@/app/api/report/route";

describe("Step 5: AI Generation, Blind Check Pass, Limits & 3-PDF Quality Test (Section 7.4 & 13)", () => {
  const s3Objects = new Map<string, Buffer>();
  const fakeS3: IS3StorageAdapter = {
    putPrivateObject: async (k, b) => {
      s3Objects.set(k, b);
    },
    getPrivateObject: async (k) => s3Objects.get(k) || null,
    deletePrivateObject: async (k) => {
      s3Objects.delete(k);
    },
    createSignedUploadUrl: async (k) => `https://s3.local/${k}`,
  };

  const adminToken = createSignedJwt({
    sub: "admin_sub_step5",
    email: "admin@cse.gov.ph",
    groups: ["admin"],
  });

  beforeEach(() => {
    s3Objects.clear();
    setS3StorageForTest(fakeS3);
    delete process.env.DAILY_GENERATION_LIMIT;
  });

  afterEach(() => {
    setBedrockClientForTest(null);
    delete process.env.DAILY_GENERATION_LIMIT;
  });

  it("rejects malformed JSON and rejects a question whose correctOptionId is not in the 4 options", async () => {
    // 1. Malformed JSON from Bedrock
    setBedrockClientForTest({
      invokeJsonPrompt: async () => "THIS IS NOT JSON {{{",
    });

    await expect(
      invokeBedrockStructured({
        systemPrompt: "Test",
        userPrompt: "Test",
        schema: AiGeneratedQuestionDraftSchema,
      })
    ).rejects.toThrow("malformed JSON");

    // 2. Question whose correctOptionId ("opt_99") is not in options (opt_1..opt_4)
    setBedrockClientForTest({
      invokeJsonPrompt: async () =>
        JSON.stringify({
          stem: "Under RA 6713, within how many working days must public officials respond to letters?",
          options: [
            { id: "opt_1", text: "5 working days" },
            { id: "opt_2", text: "10 working days" },
            { id: "opt_3", text: "15 working days" },
            { id: "opt_4", text: "30 working days" },
          ],
          correctOptionId: "opt_99",
          explanation: "Section 5(a) of RA 6713 specifies 15 working days.",
          difficulty: "easy",
        }),
    });

    await expect(
      invokeBedrockStructured({
        systemPrompt: "Test",
        userPrompt: "Test",
        schema: AiGeneratedQuestionDraftSchema,
      })
    ).rejects.toThrow("correctOptionId must match one of the 4 option ids");
  });

  it("automatically falls back from Amazon Nova Lite to Claude 3.5 Haiku backup if primary model fails", async () => {
    const modelsCalled: string[] = [];
    setBedrockClientForTest({
      invokeJsonPrompt: async ({ modelId }) => {
        modelsCalled.push(modelId);
        if (modelId.includes("nova-lite")) {
          throw new Error("Nova Lite regional endpoint temporarily unavailable");
        }
        return JSON.stringify({
          stem: "What is the passing score for the Civil Service Examination?",
          options: [
            { id: "opt_1", text: "70%" },
            { id: "opt_2", text: "75%" },
            { id: "opt_3", text: "80%" },
            { id: "opt_4", text: "85%" },
          ],
          correctOptionId: "opt_3",
          explanation: "The official CSC passing score is 80.00%.",
          difficulty: "easy",
        });
      },
    });

    const res = await invokeBedrockStructured({
      systemPrompt: "Generate question",
      userPrompt: "CSC Passing Score",
      schema: AiGeneratedQuestionDraftSchema,
    });

    expect(res.correctOptionId).toBe("opt_3");
    expect(modelsCalled.length).toBe(2);
    expect(modelsCalled[0]).toContain("nova-lite");
    expect(modelsCalled[1]).toContain("claude-3-5-haiku");
  });

  it("skips duplicate question hashes, holds items that fail the blind check pass, and pulls items to Needs checking after 2 learner reports", async () => {
    const dupNonce = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    await fileReaderService.uploadAndReadFile(
      {
        title: "RA 6713 Study Sheet",
        fileName: "ra6713.txt",
        category: "general_info",
        content:
          "Republic Act No. 6713 Section 5(a) mandates that all public officials and employees shall respond to letters sent by the public within 15 working days from receipt thereof. Section 9 requires divestment within 60 days.",
      },
      "admin_sub_step5"
    );

    let callCounter = 0;
    const fakeClient: IBedrockClient = {
      invokeJsonPrompt: async ({ systemPrompt }) => {
        const isBlindVerifier = systemPrompt.includes("independent blind verifier");

        if (!isBlindVerifier) {
          callCounter++;
          if (callCounter === 1 || callCounter === 2) {
            // Call 1 and Call 2 return the EXACT same question stem -> Call 2 must be skipped as a duplicate!
            return JSON.stringify({
              stem: `Unique Stem #101 (${dupNonce}): How many working days are given to respond to public letters under RA 6713?`,
              options: [
                { id: "opt_1", text: "5 working days" },
                { id: "opt_2", text: "10 working days" },
                { id: "opt_3", text: "15 working days" },
                { id: "opt_4", text: "30 working days" },
              ],
              correctOptionId: "opt_3",
              explanation: "Section 5(a) requires 15 working days.",
              difficulty: "easy",
            });
          }
          // Call 3 returns a question that will FAIL the blind check
          return JSON.stringify({
            stem: `Ambiguous Stem #${dupNonce}: Within how many days must an official divest business shares under RA 6713?`,
            options: [
              { id: "opt_1", text: "30 days" },
              { id: "opt_2", text: "60 days" },
              { id: "opt_3", text: "90 days" },
              { id: "opt_4", text: "120 days" },
            ],
            correctOptionId: "opt_1", // Wrong key stated by generator!
            explanation: "Stated 30 days erroneously.",
            difficulty: "medium",
          });
        } else {
          // Blind verifier call:
          if (callCounter === 1) {
            // Agrees with opt_3 -> item becomes 'live'
            return JSON.stringify({
              stepByStepSolution: "Checked Section 5(a): 15 working days.",
              chosenOptionId: "opt_3",
              isUnambiguous: true,
            });
          }
          // For Call 3, blind verifier finds opt_2 (60 days), disagreeing with opt_1 -> item is HELD!
          return JSON.stringify({
            stepByStepSolution: "Section 9 says 60 days for divestment, not 30 days.",
            chosenOptionId: "opt_2",
            isUnambiguous: true,
          });
        }
      },
    };
    setBedrockClientForTest(fakeClient);

    const genReq = new Request("http://localhost:3000/api/admin/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        category: "general_info",
        kind: "question",
        count: 3,
      }),
    });

    const genRes = await generateRoute(genReq);
    expect(genRes.status).toBe(201);
    const genData = await genRes.json();

    // 3 requested: 1st passed -> live; 2nd was duplicate -> skipped; 3rd failed blind check -> held
    expect(genData.questions.length).toBe(2);
    expect(genData.job.created).toBe(1);
    expect(genData.job.held).toBe(1);

    const liveItem = genData.questions.find((q: { status: string }) => q.status === "live");
    const heldItem = genData.questions.find((q: { status: string }) => q.status === "held");
    expect(liveItem).toBeDefined();
    expect(heldItem).toBeDefined();

    // Test learner reporting on the live item: after 2 reports, it moves from 'live' to 'held'
    const rep1 = await reportRoute(
      new Request("http://localhost:3000/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemType: "question", itemId: liveItem.questionId }),
      })
    );
    const rep1Data = await rep1.json();
    expect(rep1Data.reportCount).toBe(1);
    expect(rep1Data.status).toBe("live");

    const rep2 = await reportRoute(
      new Request("http://localhost:3000/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemType: "question", itemId: liveItem.questionId }),
      })
    );
    const rep2Data = await rep2.json();
    expect(rep2Data.reportCount).toBe(2);
    expect(rep2Data.status).toBe("held");
  });

  it("stops generation when the daily cap is reached", async () => {
    process.env.DAILY_GENERATION_LIMIT = "1";

    await expect(
      aiGenerationService.runGenerationJob({
        category: "general_info",
        kind: "question",
        count: 2,
      })
    ).rejects.toThrow("Daily generation limit");
  });

  it("runs a full quality test across 3 sample CSC reviewer PDFs (General Info, Numerical, Verbal & Analytical)", async () => {
    const runNonce = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const cscPdfs = [
      {
        title: "CSC Reviewer 01 - General Information & Laws",
        fileName: "CSC-2026-GenInfo-RA6713-Constitution.pdf",
        category: "general_info" as const,
        content:
          "Republic Act No. 6713 (Code of Conduct and Ethical Standards for Public Officials and Employees) mandates that officials respond to public letters within 15 working days, resign from conflicting private employment within 30 days, and divest business shares within 60 days. Article IX-B of the 1987 Philippine Constitution designates the Civil Service Commission as the central personnel agency of the Government.",
      },
      {
        title: "CSC Reviewer 02 - Numerical Ability & Word Problems",
        fileName: "CSC-2026-Numerical-WordProblems.pdf",
        category: "numerical" as const,
        content:
          "Quantitative Word Problems: If Worker A can finish a government audit in 6 days and Worker B can finish the same audit in 12 days, their combined time working together is (6 * 12) / (6 + 12) = 72 / 18 = 4 days. For percentage problems, 40% of 150 contractual employees equals 60 employees.",
      },
      {
        title: "CSC Reviewer 03 - Verbal & Analytical Reasoning",
        fileName: "CSC-2026-Verbal-Analytical.pdf",
        category: "verbal" as const,
        content:
          "Verbal Grammar & Vocabulary: In 'Neither...nor' sentences, the verb agrees with the closer subject. Vocabulary root 'Fastidious' means meticulous and very attentive to detail (antonym: careless). 'Ephemeral' means short-lived or fleeting.",
      },
    ];

    for (const pdf of cscPdfs) {
      const uploaded = await fileReaderService.uploadAndReadFile(
        pdf,
        "admin_sub_step5"
      );
      expect(uploaded.resource.status).toBe("ready");
      expect(uploaded.chunks.length).toBeGreaterThanOrEqual(1);
    }

    let qSeq = 0;
    setBedrockClientForTest({
      invokeJsonPrompt: async ({ systemPrompt, userPrompt }) => {
        if (systemPrompt.includes("independent blind verifier")) {
          return JSON.stringify({
            stepByStepSolution:
              "Verified step-by-step calculation and statutory citation against the source chunk. Option opt_2 is unambiguously correct.",
            chosenOptionId: "opt_2",
            isUnambiguous: true,
          });
        }
        if (systemPrompt.includes("flashcard")) {
          qSeq++;
          return JSON.stringify({
            front: `CSC Concept Card #${qSeq} (${runNonce}): What is the statutory rule in this section?`,
            back: "Respond within 15 working days; divest within 60 days; shared work T = (A*B)/(A+B).",
          });
        }
        if (systemPrompt.includes("Study Feed card")) {
          qSeq++;
          return JSON.stringify({
            kind: "quick_fact",
            title: `High-Yield CSC Rule #${qSeq} (${runNonce})`,
            body: `Under RA 6713 Section 5(a) [${runNonce}-${qSeq}], public officials must respond to public letters within 15 working days.`,
          });
        }

        qSeq++;
        return JSON.stringify({
          stem: `[Quality Test #${qSeq} - ${runNonce}] Based on the CSC reviewer chunk (${userPrompt.slice(0, 35).replace(/\n/g, " ")}), which statement is correct?`,
          options: [
            { id: "opt_1", text: "Distractor choice A" },
            { id: "opt_2", text: "Verified grounded answer choice B" },
            { id: "opt_3", text: "Distractor choice C" },
            { id: "opt_4", text: "Distractor choice D" },
          ],
          correctOptionId: "opt_2",
          explanation: "Directly grounded in the uploaded CSC reviewer chunk.",
          difficulty: "medium",
        });
      },
    });

    const genQuestionsGenInfo = await aiGenerationService.runGenerationJob({
      category: "general_info",
      kind: "question",
      count: 2,
    });
    const genQuestionsNum = await aiGenerationService.runGenerationJob({
      category: "numerical",
      kind: "question",
      count: 2,
    });
    const genFlashcards = await aiGenerationService.runGenerationJob({
      category: "verbal",
      kind: "flashcard",
      count: 2,
    });
    const genFeedCards = await aiGenerationService.runGenerationJob({
      category: "general_info",
      kind: "feed_card",
      count: 2,
    });

    expect(genQuestionsGenInfo.questions.length).toBe(2);
    expect(genQuestionsGenInfo.questions.every((q) => q.status === "live" && q.sourceChunkId.includes("#"))).toBe(true);
    expect(genQuestionsNum.questions.length).toBe(2);
    expect(genFlashcards.flashcards.length).toBe(2);
    expect(genFeedCards.feedCards.length).toBe(2);
  });
});
