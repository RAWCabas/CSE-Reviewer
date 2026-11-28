import {
  GetCommand,
  PutCommand,
  QueryCommand,
  DeleteCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { getDynamoDocClient } from "@/lib/dynamodb";
import { DDB_TABLES } from "@/lib/config";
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

const STATIC_SUBJECTS: Subject[] = [
  {
    id: "verbal",
    name: "Verbal Ability",
    description: "Grammar, Vocabulary, Paragraph Organization, and Reading Comprehension",
    weightPercentage: 35,
    order: 1,
  },
  {
    id: "analytical",
    name: "Analytical Ability",
    description: "Syllogisms, Formal Logic, Word Analogies, and Number Sequences",
    weightPercentage: 25,
    order: 2,
  },
  {
    id: "numerical",
    name: "Numerical Ability",
    description: "Word Problems, Percentages, Ratio and Proportion, and Arithmetic",
    weightPercentage: 25,
    order: 3,
  },
  {
    id: "gen_info",
    name: "General Information",
    description: "1987 Philippine Constitution, RA 6713 Code of Ethics, Human Rights, and Environment",
    weightPercentage: 15,
    order: 4,
  },
  {
    id: "clerical",
    name: "Clerical Operations",
    description: "Alphabetizing, Filing Rules, Spelling, and Clerical Reasoning (Sub-Prof)",
    weightPercentage: 25,
    order: 5,
  },
];

export class DynamoDbCseRepository implements ICseRepository {
  private get client() {
    return getDynamoDocClient();
  }

  // 1. cse-users
  async getUser(userId: string): Promise<CseUser | null> {
    const res = await this.client.send(
      new GetCommand({
        TableName: DDB_TABLES.users,
        Key: { userId },
      })
    );
    return res.Item ? CseUserSchema.parse(res.Item) : null;
  }

  async putUser(user: CseUser): Promise<CseUser> {
    const validated = CseUserSchema.parse(user);
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.users,
        Item: validated,
      })
    );
    return validated;
  }

  // 2. cse-resources
  async getResource(resourceId: string): Promise<CseResource | null> {
    const res = await this.client.send(
      new GetCommand({
        TableName: DDB_TABLES.resources,
        Key: { resourceId },
      })
    );
    return res.Item ? CseResourceSchema.parse(res.Item) : null;
  }

  async listResources(): Promise<CseResource[]> {
    const res = await this.client.send(
      new ScanCommand({
        TableName: DDB_TABLES.resources,
      })
    );
    return (res.Items || [])
      .map((item) => CseResourceSchema.parse(item))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async putResource(resource: CseResource): Promise<CseResource> {
    const validated = CseResourceSchema.parse(resource);
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.resources,
        Item: validated,
      })
    );
    return validated;
  }

  async removeResourceAndRetireItems(resourceId: string): Promise<void> {
    // Delete resource record
    await this.client.send(
      new DeleteCommand({
        TableName: DDB_TABLES.resources,
        Key: { resourceId },
      })
    );

    // Delete all chunks for resourceId
    const chunks = await this.getChunksByResource(resourceId);
    for (const c of chunks) {
      await this.client.send(
        new DeleteCommand({
          TableName: DDB_TABLES.chunks,
          Key: { resourceId: c.resourceId, chunkIndex: c.chunkIndex },
        })
      );
    }

    // Retire all questions created from this resourceId
    const allQuestions = await this.listAllCseQuestions();
    for (const q of allQuestions) {
      if (q.resourceId === resourceId && q.status !== "retired") {
        await this.putCseQuestion({ ...q, status: "retired" });
      }
    }
  }

  // 3. cse-chunks
  async putChunks(chunks: CseChunk[]): Promise<void> {
    for (const chunk of chunks) {
      const validated = CseChunkSchema.parse(chunk);
      await this.client.send(
        new PutCommand({
          TableName: DDB_TABLES.chunks,
          Item: validated,
        })
      );
    }
  }

  async getChunksByResource(resourceId: string): Promise<CseChunk[]> {
    const res = await this.client.send(
      new QueryCommand({
        TableName: DDB_TABLES.chunks,
        KeyConditionExpression: "resourceId = :rid",
        ExpressionAttributeValues: { ":rid": resourceId },
      })
    );
    return (res.Items || [])
      .map((item) => CseChunkSchema.parse(item))
      .sort((a, b) => a.chunkIndex - b.chunkIndex);
  }

  async getChunk(resourceId: string, chunkIndex: number): Promise<CseChunk | null> {
    const res = await this.client.send(
      new GetCommand({
        TableName: DDB_TABLES.chunks,
        Key: { resourceId, chunkIndex },
      })
    );
    return res.Item ? CseChunkSchema.parse(res.Item) : null;
  }

  // 4. cse-questions (with GSI byCategoryStatus)
  async putCseQuestion(question: CseQuestion): Promise<CseQuestion> {
    const validated = CseQuestionSchema.parse(question);
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.questions,
        Item: {
          ...validated,
          categoryStatus: `${validated.category}#${validated.status}`,
        },
      })
    );
    return validated;
  }

  async getCseQuestion(questionId: string): Promise<CseQuestion | null> {
    const res = await this.client.send(
      new GetCommand({
        TableName: DDB_TABLES.questions,
        Key: { questionId },
      })
    );
    if (!res.Item) return null;
    const { categoryStatus: _cs, ...clean } = res.Item;
    return CseQuestionSchema.parse(clean);
  }

  async listCseQuestionsByCategoryStatus(
    category: Category,
    status: QuestionStatus,
    topic?: string
  ): Promise<CseQuestion[]> {
    const categoryStatus = `${category}#${status}`;
    const res = await this.client.send(
      new QueryCommand({
        TableName: DDB_TABLES.questions,
        IndexName: "byCategoryStatus",
        KeyConditionExpression: topic
          ? "categoryStatus = :cs AND topic = :tp"
          : "categoryStatus = :cs",
        ExpressionAttributeValues: topic
          ? { ":cs": categoryStatus, ":tp": topic }
          : { ":cs": categoryStatus },
      })
    );
    return (res.Items || []).map((item) => {
      const { categoryStatus: _cs, ...clean } = item;
      return CseQuestionSchema.parse(clean);
    });
  }

  async listAllCseQuestions(status?: QuestionStatus): Promise<CseQuestion[]> {
    const res = await this.client.send(
      new ScanCommand({
        TableName: DDB_TABLES.questions,
      })
    );
    const items = (res.Items || []).map((item) => {
      const { categoryStatus: _cs, ...clean } = item;
      return CseQuestionSchema.parse(clean);
    });
    return status ? items.filter((q) => q.status === status) : items;
  }

  async findQuestionByHash(textHash: string): Promise<CseQuestion | null> {
    const all = await this.listAllCseQuestions();
    return all.find((q) => q.textHash === textHash) || null;
  }

  // 5. cse-passages
  async putCsePassage(passage: CsePassage): Promise<CsePassage> {
    const validated = CsePassageSchema.parse(passage);
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.passages,
        Item: validated,
      })
    );
    return validated;
  }

  async getCsePassage(passageId: string): Promise<CsePassage | null> {
    const res = await this.client.send(
      new GetCommand({
        TableName: DDB_TABLES.passages,
        Key: { passageId },
      })
    );
    return res.Item ? CsePassageSchema.parse(res.Item) : null;
  }

  // 6. cse-flashcards
  async putCseFlashcard(card: CseFlashcard): Promise<CseFlashcard> {
    const validated = CseFlashcardSchema.parse(card);
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.flashcards,
        Item: {
          ...validated,
          categoryStatus: `${validated.category}#${validated.status}`,
        },
      })
    );
    return validated;
  }

  async getCseFlashcard(cardId: string): Promise<CseFlashcard | null> {
    const res = await this.client.send(
      new GetCommand({
        TableName: DDB_TABLES.flashcards,
        Key: { cardId },
      })
    );
    if (!res.Item) return null;
    const { categoryStatus: _cs, ...clean } = res.Item;
    return CseFlashcardSchema.parse(clean);
  }

  async listCseFlashcardsByCategoryStatus(
    category: Category,
    status: QuestionStatus
  ): Promise<CseFlashcard[]> {
    const res = await this.client.send(
      new QueryCommand({
        TableName: DDB_TABLES.flashcards,
        IndexName: "byCategoryStatus",
        KeyConditionExpression: "categoryStatus = :cs",
        ExpressionAttributeValues: { ":cs": `${category}#${status}` },
      })
    );
    return (res.Items || []).map((item) => {
      const { categoryStatus: _cs, ...clean } = item;
      return CseFlashcardSchema.parse(clean);
    });
  }

  // 7. cse-feed-cards
  async putCseFeedCard(card: CseFeedCard): Promise<CseFeedCard> {
    const validated = CseFeedCardSchema.parse(card);
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.feedCards,
        Item: {
          ...validated,
          categoryStatus: `${validated.category}#${validated.status}`,
        },
      })
    );
    return validated;
  }

  async getCseFeedCard(cardId: string): Promise<CseFeedCard | null> {
    const res = await this.client.send(
      new GetCommand({
        TableName: DDB_TABLES.feedCards,
        Key: { cardId },
      })
    );
    if (!res.Item) return null;
    const { categoryStatus: _cs, ...clean } = res.Item;
    return CseFeedCardSchema.parse(clean);
  }

  async listCseFeedCardsByCategoryStatus(
    category: Category,
    status: QuestionStatus
  ): Promise<CseFeedCard[]> {
    const res = await this.client.send(
      new QueryCommand({
        TableName: DDB_TABLES.feedCards,
        IndexName: "byCategoryStatus",
        KeyConditionExpression: "categoryStatus = :cs",
        ExpressionAttributeValues: { ":cs": `${category}#${status}` },
      })
    );
    return (res.Items || []).map((item) => {
      const { categoryStatus: _cs, ...clean } = item;
      return CseFeedCardSchema.parse(clean);
    });
  }

  // 8. cse-attempts
  async putCseAttempt(attempt: CseAttempt): Promise<CseAttempt> {
    const validated = CseAttemptSchema.parse(attempt);
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.attempts,
        Item: validated,
      })
    );
    return validated;
  }

  async getCseAttempt(userId: string, attemptId: string): Promise<CseAttempt | null> {
    const all = await this.listCseAttemptsByUser(userId);
    return all.find((a) => a.attemptId === attemptId) || null;
  }

  async listCseAttemptsByUser(userId: string): Promise<CseAttempt[]> {
    const res = await this.client.send(
      new QueryCommand({
        TableName: DDB_TABLES.attempts,
        KeyConditionExpression: "userId = :uid",
        ExpressionAttributeValues: { ":uid": userId },
      })
    );
    return (res.Items || [])
      .map((item) => CseAttemptSchema.parse(item))
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
  }

  // 9. cse-seen
  async getSeenQuestions(userId: string): Promise<CseSeen[]> {
    const res = await this.client.send(
      new QueryCommand({
        TableName: DDB_TABLES.seen,
        KeyConditionExpression: "userId = :uid",
        ExpressionAttributeValues: { ":uid": userId },
      })
    );
    return (res.Items || []).map((item) => CseSeenSchema.parse(item));
  }

  async markQuestionSeen(
    userId: string,
    questionId: string,
    seenAt: string
  ): Promise<CseSeen> {
    const existingList = await this.getSeenQuestions(userId);
    const existing = existingList.find((s) => s.questionId === questionId);
    const record: CseSeen = CseSeenSchema.parse({
      userId,
      questionId,
      lastSeenAt: seenAt,
      timesSeen: existing ? existing.timesSeen + 1 : 1,
    });
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.seen,
        Item: record,
      })
    );
    return record;
  }

  // 10. cse-vault
  async getCseVaultEntries(userId: string): Promise<CseVault[]> {
    const res = await this.client.send(
      new QueryCommand({
        TableName: DDB_TABLES.vault,
        KeyConditionExpression: "userId = :uid",
        ExpressionAttributeValues: { ":uid": userId },
      })
    );
    return (res.Items || []).map((item) => CseVaultSchema.parse(item));
  }

  async putCseVaultEntry(entry: CseVault): Promise<CseVault> {
    const validated = CseVaultSchema.parse(entry);
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.vault,
        Item: validated,
      })
    );
    return validated;
  }

  // 11. cse-flashcard-progress (with GSI byUserDueAt)
  async getCseFlashcardProgress(
    userId: string,
    dueBeforeIso?: string
  ): Promise<CseFlashcardProgress[]> {
    const res = await this.client.send(
      new QueryCommand({
        TableName: DDB_TABLES.flashcardProgress,
        IndexName: dueBeforeIso ? "byUserDueAt" : undefined,
        KeyConditionExpression: dueBeforeIso
          ? "userId = :uid AND dueAt <= :due"
          : "userId = :uid",
        ExpressionAttributeValues: dueBeforeIso
          ? { ":uid": userId, ":due": dueBeforeIso }
          : { ":uid": userId },
      })
    );
    return (res.Items || []).map((item) => CseFlashcardProgressSchema.parse(item));
  }

  async putCseFlashcardProgress(
    progress: CseFlashcardProgress
  ): Promise<CseFlashcardProgress> {
    const validated = CseFlashcardProgressSchema.parse(progress);
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.flashcardProgress,
        Item: validated,
      })
    );
    return validated;
  }

  // 12. cse-feed-progress
  async getCseFeedProgress(userId: string): Promise<CseFeedProgress[]> {
    const res = await this.client.send(
      new QueryCommand({
        TableName: DDB_TABLES.feedProgress,
        KeyConditionExpression: "userId = :uid",
        ExpressionAttributeValues: { ":uid": userId },
      })
    );
    return (res.Items || []).map((item) => CseFeedProgressSchema.parse(item));
  }

  async putCseFeedProgress(progress: CseFeedProgress): Promise<CseFeedProgress> {
    const validated = CseFeedProgressSchema.parse(progress);
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.feedProgress,
        Item: validated,
      })
    );
    return validated;
  }

  // 13. cse-generation-jobs
  async putGenerationJob(job: CseGenerationJob): Promise<CseGenerationJob> {
    const validated = CseGenerationJobSchema.parse(job);
    await this.client.send(
      new PutCommand({
        TableName: DDB_TABLES.generationJobs,
        Item: validated,
      })
    );
    return validated;
  }

  async getGenerationJob(jobId: string): Promise<CseGenerationJob | null> {
    const res = await this.client.send(
      new GetCommand({
        TableName: DDB_TABLES.generationJobs,
        Key: { jobId },
      })
    );
    return res.Item ? CseGenerationJobSchema.parse(res.Item) : null;
  }

  async listGenerationJobs(): Promise<CseGenerationJob[]> {
    const res = await this.client.send(
      new ScanCommand({
        TableName: DDB_TABLES.generationJobs,
      })
    );
    return (res.Items || [])
      .map((item) => CseGenerationJobSchema.parse(item))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Account Deletion across all learner tables
  async deleteUserData(userId: string): Promise<void> {
    await this.client.send(
      new DeleteCommand({
        TableName: DDB_TABLES.users,
        Key: { userId },
      })
    );

    const attempts = await this.listCseAttemptsByUser(userId);
    for (const a of attempts) {
      await this.client.send(
        new DeleteCommand({
          TableName: DDB_TABLES.attempts,
          Key: { userId, startedAtAttemptId: a.startedAtAttemptId },
        })
      );
    }

    const seen = await this.getSeenQuestions(userId);
    for (const s of seen) {
      await this.client.send(
        new DeleteCommand({
          TableName: DDB_TABLES.seen,
          Key: { userId, questionId: s.questionId },
        })
      );
    }

    const vault = await this.getCseVaultEntries(userId);
    for (const v of vault) {
      await this.client.send(
        new DeleteCommand({
          TableName: DDB_TABLES.vault,
          Key: { userId, questionId: v.questionId },
        })
      );
    }

    const fcProg = await this.getCseFlashcardProgress(userId);
    for (const fp of fcProg) {
      await this.client.send(
        new DeleteCommand({
          TableName: DDB_TABLES.flashcardProgress,
          Key: { userId, cardId: fp.cardId },
        })
      );
    }

    const feedProg = await this.getCseFeedProgress(userId);
    for (const fdp of feedProg) {
      await this.client.send(
        new DeleteCommand({
          TableName: DDB_TABLES.feedProgress,
          Key: { userId, cardId: fdp.cardId },
        })
      );
    }
  }

  // ==========================================================================
  // Compatibility Accessors
  // ==========================================================================

  async getSubjects(): Promise<Subject[]> {
    return STATIC_SUBJECTS;
  }

  async getTopics(): Promise<Topic[]> {
    return [];
  }

  async getContentSets(): Promise<ContentSet[]> {
    return [];
  }

  async getQuestions(filter?: {
    subjectId?: string;
    topicId?: string;
    level?: string;
    status?: string;
    limit?: number;
  }): Promise<Question[]> {
    const all = await this.listAllCseQuestions("live");
    let mapped: Question[] = all.map((q) => ({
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

    if (filter?.subjectId) {
      mapped = mapped.filter((q) => q.subjectId === filter.subjectId);
    }
    if (filter?.limit) {
      mapped = mapped.slice(0, filter.limit);
    }
    return mapped;
  }

  async getQuestionById(id: string): Promise<Question | null> {
    const q = await this.getCseQuestion(id);
    if (!q) return null;
    return {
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
    };
  }

  async getPassageById(id: string): Promise<Passage | null> {
    const p = await this.getCsePassage(id);
    if (!p) return null;
    return {
      id: p.passageId,
      contentSetId: p.sourceChunkId,
      subjectId: p.category,
      topicId: p.topic,
      text: p.text,
      createdAt: new Date().toISOString(),
    };
  }

  async getLessons(): Promise<Lesson[]> {
    return [];
  }

  async getLessonById(): Promise<Lesson | null> {
    return null;
  }

  async getFlashcards(): Promise<Flashcard[]> {
    return [];
  }

  async saveQuizAttempt(attempt: QuizAttempt): Promise<QuizAttempt> {
    return attempt;
  }

  async getQuizAttempt(): Promise<QuizAttempt | null> {
    return null;
  }

  async getUserAttempts(): Promise<QuizAttempt[]> {
    return [];
  }

  async getTopicStats(): Promise<TopicStat[]> {
    return [];
  }

  async updateTopicStat(): Promise<void> {}

  async getMistakeVault(): Promise<MistakeEntry[]> {
    return [];
  }

  async recordMistake(): Promise<void> {}

  async updateMistake(): Promise<void> {}

  async getFlashcardProgress(): Promise<FlashcardProgress[]> {
    return [];
  }

  async updateFlashcardProgress(): Promise<void> {}
}
