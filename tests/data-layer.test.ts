import { describe, it, expect, beforeEach } from "vitest";
import fs from "fs";
import path from "path";
import {
  getSection12TableDefinitions,
  setDynamoDocClientForTest,
} from "@/lib/dynamodb";
import { DynamoDbCseRepository } from "@/repositories/dynamodb";
import { cseDataService } from "@/services/data-service";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

function collectFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      results.push(full);
    }
  }
  return results;
}

describe("Step 3: Section 12 DynamoDB Table Definitions & Repositories", () => {
  it("defines all 13 Section 12 DynamoDB tables with exact cse-* names and 3 GSIs", () => {
    const defs = getSection12TableDefinitions();
    expect(defs.length).toBe(13);

    const names = defs.map((d) => d.TableName);
    expect(names).toEqual([
      "cse-users",
      "cse-resources",
      "cse-chunks",
      "cse-questions",
      "cse-passages",
      "cse-flashcards",
      "cse-feed-cards",
      "cse-attempts",
      "cse-seen",
      "cse-vault",
      "cse-flashcard-progress",
      "cse-feed-progress",
      "cse-generation-jobs",
    ]);

    const questionsTable = defs.find((d) => d.TableName === "cse-questions");
    expect(questionsTable?.GlobalSecondaryIndexes?.[0]?.IndexName).toBe(
      "byCategoryStatus"
    );

    const fcProgressTable = defs.find(
      (d) => d.TableName === "cse-flashcard-progress"
    );
    expect(fcProgressTable?.GlobalSecondaryIndexes?.[0]?.IndexName).toBe(
      "byUserDueAt"
    );

    const feedCardsTable = defs.find((d) => d.TableName === "cse-feed-cards");
    expect(feedCardsTable?.GlobalSecondaryIndexes?.[0]?.IndexName).toBe(
      "byCategoryStatus"
    );
  });

  it("DynamoDbCseRepository sends commands to the exact cse-* tables and GSIs", async () => {
    const sentCommands: Array<{ name: string; input: Record<string, unknown> }> = [];
    const fakeDocClient = {
      send: async (cmd: { constructor: { name: string }; input: Record<string, unknown> }) => {
        sentCommands.push({ name: cmd.constructor.name, input: cmd.input });
        if (cmd.constructor.name === "GetCommand") {
          return { Item: undefined };
        }
        if (cmd.constructor.name === "QueryCommand" || cmd.constructor.name === "ScanCommand") {
          return { Items: [] };
        }
        return {};
      },
    } as unknown as DynamoDBDocumentClient;

    setDynamoDocClientForTest(fakeDocClient);
    const repo = new DynamoDbCseRepository();
    const nowIso = new Date().toISOString();

    await repo.putUser({
      userId: "sub_user_1",
      displayName: "Andres Bonifacio",
      track: "professional",
      dailyGoal: 15,
      streakDays: 4,
      lastActiveDate: "2026-11-28",
      createdAt: nowIso,
    });

    await repo.listCseQuestionsByCategoryStatus("verbal", "live", "Grammar");
    await repo.getCseFlashcardProgress("sub_user_1", nowIso);

    expect(sentCommands[0].input.TableName).toBe("cse-users");
    expect(sentCommands[1].input.TableName).toBe("cse-questions");
    expect(sentCommands[1].input.IndexName).toBe("byCategoryStatus");
    expect(sentCommands[2].input.TableName).toBe("cse-flashcard-progress");
    expect(sentCommands[2].input.IndexName).toBe("byUserDueAt");

    setDynamoDocClientForTest(null);
  });

  it("persists entities via CseDataService and retires all items when a resource is removed", async () => {
    const nowIso = new Date().toISOString();
    const resourceId = `res_test_${Date.now()}`;

    await cseDataService.saveResource({
      resourceId,
      title: "CSC 2026 Reviewer Packet",
      fileName: "csc-2026.pdf",
      s3Key: `uploads/${resourceId}/csc-2026.pdf`,
      category: "general_info",
      status: "ready",
      pageCount: 12,
      uploadedBy: "admin_sub_1",
      createdAt: nowIso,
    });

    await cseDataService.saveChunks([
      {
        resourceId,
        chunkIndex: 0,
        text: "Republic Act No. 6713 requires public officials to respond to letters within 15 working days.",
        category: "general_info",
        topic: "RA 6713",
        tokenCount: 24,
      },
    ]);

    const qId = `q_from_res_${Date.now()}`;
    await cseDataService.saveQuestion({
      questionId: qId,
      category: "general_info",
      topic: "RA 6713",
      track: "professional",
      stem: "Under RA 6713, within how many working days must officials respond to public letters?",
      options: [
        { id: "opt_1", text: "5 working days" },
        { id: "opt_2", text: "10 working days" },
        { id: "opt_3", text: "15 working days" },
        { id: "opt_4", text: "30 working days" },
      ],
      correctOptionId: "opt_3",
      explanation: "Section 5(a) of RA 6713 mandates a 15-working-day response time.",
      difficulty: "easy",
      angle: "definition",
      sourceChunkId: `${resourceId}#0`,
      resourceId,
      textHash: `hash_${qId}`,
      status: "live",
      reportCount: 0,
      createdAt: nowIso,
    });

    const liveBefore = await cseDataService.listQuestionsByCategory(
      "general_info",
      "live"
    );
    expect(liveBefore.some((q) => q.questionId === qId)).toBe(true);

    // Removing the resource retires questions made from it and deletes its chunks
    await cseDataService.removeResource(resourceId);

    const chunksAfter = await cseDataService.getChunksByResource(resourceId);
    expect(chunksAfter.length).toBe(0);

    const liveAfter = await cseDataService.listQuestionsByCategory(
      "general_info",
      "live"
    );
    expect(liveAfter.some((q) => q.questionId === qId)).toBe(false);

    const retiredAfter = await cseDataService.listQuestionsByCategory(
      "general_info",
      "retired"
    );
    expect(retiredAfter.some((q) => q.questionId === qId)).toBe(true);
  });

  it("enforces strict layer separation: no page or API route in src/app/** imports from @/repositories", () => {
    const appDir = path.join(process.cwd(), "src/app");
    const appFiles = collectFiles(appDir);
    expect(appFiles.length).toBeGreaterThan(0);

    for (const file of appFiles) {
      const content = fs.readFileSync(file, "utf-8");
      expect(content).not.toMatch(/from\s+["']@\/repositories/);
      expect(content).not.toMatch(/from\s+["']\.\.\/.*repositories/);
    }
  });

  it("has no hard-coded SEED_QUESTIONS or seed.ts in the repository", () => {
    const seedScriptPath = path.join(process.cwd(), "scripts/seed.ts");
    expect(fs.existsSync(seedScriptPath)).toBe(false);

    const srcFiles = collectFiles(path.join(process.cwd(), "src"));
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf-8");
      expect(content).not.toContain("SEED_QUESTIONS");
      expect(content).not.toContain("SEED_FLASHCARDS");
    }
  });
});
