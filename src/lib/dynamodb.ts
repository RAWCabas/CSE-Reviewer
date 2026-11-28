import {
  DynamoDBClient,
  CreateTableCommandInput,
} from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { getAwsRegion, DDB_TABLES } from "@/lib/config";

let docClientInstance: DynamoDBDocumentClient | null = null;

export function getDynamoDocClient(): DynamoDBDocumentClient {
  if (docClientInstance) return docClientInstance;

  const client = new DynamoDBClient({
    region: getAwsRegion(),
  });

  docClientInstance = DynamoDBDocumentClient.from(client, {
    marshallOptions: {
      removeUndefinedValues: true,
    },
  });

  return docClientInstance;
}

export function setDynamoDocClientForTest(client: DynamoDBDocumentClient | null) {
  docClientInstance = client;
}

/**
 * Returns the 13 Section 12 DynamoDB table definitions (On-Demand PAY_PER_REQUEST)
 * including the 3 GSIs (byCategoryStatus on questions/flashcards/feed-cards, byUserDueAt on flashcard-progress).
 */
export function getSection12TableDefinitions(): CreateTableCommandInput[] {
  return [
    {
      TableName: DDB_TABLES.users,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [{ AttributeName: "userId", KeyType: "HASH" }],
      AttributeDefinitions: [{ AttributeName: "userId", AttributeType: "S" }],
    },
    {
      TableName: DDB_TABLES.resources,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [{ AttributeName: "resourceId", KeyType: "HASH" }],
      AttributeDefinitions: [{ AttributeName: "resourceId", AttributeType: "S" }],
    },
    {
      TableName: DDB_TABLES.chunks,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [
        { AttributeName: "resourceId", KeyType: "HASH" },
        { AttributeName: "chunkIndex", KeyType: "RANGE" },
      ],
      AttributeDefinitions: [
        { AttributeName: "resourceId", AttributeType: "S" },
        { AttributeName: "chunkIndex", AttributeType: "N" },
      ],
    },
    {
      TableName: DDB_TABLES.questions,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [{ AttributeName: "questionId", KeyType: "HASH" }],
      AttributeDefinitions: [
        { AttributeName: "questionId", AttributeType: "S" },
        { AttributeName: "categoryStatus", AttributeType: "S" },
        { AttributeName: "topic", AttributeType: "S" },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: "byCategoryStatus",
          KeySchema: [
            { AttributeName: "categoryStatus", KeyType: "HASH" },
            { AttributeName: "topic", KeyType: "RANGE" },
          ],
          Projection: { ProjectionType: "ALL" },
        },
      ],
    },
    {
      TableName: DDB_TABLES.passages,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [{ AttributeName: "passageId", KeyType: "HASH" }],
      AttributeDefinitions: [{ AttributeName: "passageId", AttributeType: "S" }],
    },
    {
      TableName: DDB_TABLES.flashcards,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [{ AttributeName: "cardId", KeyType: "HASH" }],
      AttributeDefinitions: [
        { AttributeName: "cardId", AttributeType: "S" },
        { AttributeName: "categoryStatus", AttributeType: "S" },
        { AttributeName: "topic", AttributeType: "S" },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: "byCategoryStatus",
          KeySchema: [
            { AttributeName: "categoryStatus", KeyType: "HASH" },
            { AttributeName: "topic", KeyType: "RANGE" },
          ],
          Projection: { ProjectionType: "ALL" },
        },
      ],
    },
    {
      TableName: DDB_TABLES.feedCards,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [{ AttributeName: "cardId", KeyType: "HASH" }],
      AttributeDefinitions: [
        { AttributeName: "cardId", AttributeType: "S" },
        { AttributeName: "categoryStatus", AttributeType: "S" },
        { AttributeName: "topic", AttributeType: "S" },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: "byCategoryStatus",
          KeySchema: [
            { AttributeName: "categoryStatus", KeyType: "HASH" },
            { AttributeName: "topic", KeyType: "RANGE" },
          ],
          Projection: { ProjectionType: "ALL" },
        },
      ],
    },
    {
      TableName: DDB_TABLES.attempts,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [
        { AttributeName: "userId", KeyType: "HASH" },
        { AttributeName: "startedAtAttemptId", KeyType: "RANGE" },
      ],
      AttributeDefinitions: [
        { AttributeName: "userId", AttributeType: "S" },
        { AttributeName: "startedAtAttemptId", AttributeType: "S" },
      ],
    },
    {
      TableName: DDB_TABLES.seen,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [
        { AttributeName: "userId", KeyType: "HASH" },
        { AttributeName: "questionId", KeyType: "RANGE" },
      ],
      AttributeDefinitions: [
        { AttributeName: "userId", AttributeType: "S" },
        { AttributeName: "questionId", AttributeType: "S" },
      ],
    },
    {
      TableName: DDB_TABLES.vault,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [
        { AttributeName: "userId", KeyType: "HASH" },
        { AttributeName: "questionId", KeyType: "RANGE" },
      ],
      AttributeDefinitions: [
        { AttributeName: "userId", AttributeType: "S" },
        { AttributeName: "questionId", AttributeType: "S" },
      ],
    },
    {
      TableName: DDB_TABLES.flashcardProgress,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [
        { AttributeName: "userId", KeyType: "HASH" },
        { AttributeName: "cardId", KeyType: "RANGE" },
      ],
      AttributeDefinitions: [
        { AttributeName: "userId", AttributeType: "S" },
        { AttributeName: "cardId", AttributeType: "S" },
        { AttributeName: "dueAt", AttributeType: "S" },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: "byUserDueAt",
          KeySchema: [
            { AttributeName: "userId", KeyType: "HASH" },
            { AttributeName: "dueAt", KeyType: "RANGE" },
          ],
          Projection: { ProjectionType: "ALL" },
        },
      ],
    },
    {
      TableName: DDB_TABLES.feedProgress,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [
        { AttributeName: "userId", KeyType: "HASH" },
        { AttributeName: "cardId", KeyType: "RANGE" },
      ],
      AttributeDefinitions: [
        { AttributeName: "userId", AttributeType: "S" },
        { AttributeName: "cardId", AttributeType: "S" },
      ],
    },
    {
      TableName: DDB_TABLES.generationJobs,
      BillingMode: "PAY_PER_REQUEST",
      KeySchema: [{ AttributeName: "jobId", KeyType: "HASH" }],
      AttributeDefinitions: [{ AttributeName: "jobId", AttributeType: "S" }],
    },
  ];
}
