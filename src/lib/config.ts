// ============================================================================
// Environment & Application Configuration (Revision Brief 01 — Section 9)
// ============================================================================

export function getAwsRegion(): string {
  return process.env.AWS_REGION || "ap-southeast-2";
}

export function getCognitoUserPoolId(): string | undefined {
  const raw =
    process.env.COGNITO_USER_POOL_ID ||
    process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID;
  return raw ? raw.trim() : undefined;
}

export function getCognitoClientId(): string | undefined {
  const raw =
    process.env.COGNITO_CLIENT_ID ||
    process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID;
  return raw ? raw.trim() : undefined;
}

export function getS3BucketUploads(): string {
  return process.env.S3_BUCKET_UPLOADS || "cse-uploads-private";
}

export function getBedrockModelId(): string {
  return process.env.BEDROCK_MODEL_ID || "apac.amazon.nova-lite-v1:0";
}

export function getBedrockFallbackModelId(): string {
  return (
    process.env.BEDROCK_FALLBACK_MODEL_ID ||
    "anthropic.claude-3-5-haiku-20241022-v1:0"
  );
}

export function getSecondsPerItem(): number {
  const raw = Number(process.env.SECONDS_PER_ITEM);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 60;
}

export const ANSWER_GRACE_SECONDS = 5;
export const VAULT_RECOVERY_MAX_ITEMS = 20;
export const DEFAULT_DAILY_GOAL = 15;
export const NEW_FLASHCARDS_PER_SUBJECT_PER_DAY = 10;
export const REPORT_THRESHOLD = 2;
export const POOL_LOW_WATERMARK = 30;

export function getDailyGenerationLimit(): number {
  const raw = Number(process.env.DAILY_GENERATION_LIMIT);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 200;
}

export function getMonthlyGenerationLimit(): number {
  const raw = Number(process.env.MONTHLY_GENERATION_LIMIT);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 3000;
}

export const DDB_TABLES = {
  users: process.env.DDB_TABLE_USERS || "cse-users",
  resources: process.env.DDB_TABLE_RESOURCES || "cse-resources",
  chunks: process.env.DDB_TABLE_CHUNKS || "cse-chunks",
  questions: process.env.DDB_TABLE_QUESTIONS || "cse-questions",
  passages: process.env.DDB_TABLE_PASSAGES || "cse-passages",
  flashcards: process.env.DDB_TABLE_FLASHCARDS || "cse-flashcards",
  feedCards: process.env.DDB_TABLE_FEED_CARDS || "cse-feed-cards",
  attempts: process.env.DDB_TABLE_ATTEMPTS || "cse-attempts",
  seen: process.env.DDB_TABLE_SEEN || "cse-seen",
  vault: process.env.DDB_TABLE_VAULT || "cse-vault",
  flashcardProgress:
    process.env.DDB_TABLE_FLASHCARD_PROGRESS || "cse-flashcard-progress",
  feedProgress: process.env.DDB_TABLE_FEED_PROGRESS || "cse-feed-progress",
  generationJobs:
    process.env.DDB_TABLE_GENERATION_JOBS || "cse-generation-jobs",
} as const;

export const EXAM_TRACK_CONFIG = {
  professional: {
    label: "Professional",
    totalQuestions: 170,
    totalMinutes: 190,
    passingPercent: 80,
    weights: {
      verbal: 0.35,
      analytical: 0.25,
      numerical: 0.25,
      general_info: 0.15,
    },
  },
  subprofessional: {
    label: "Sub-Professional",
    totalQuestions: 165,
    totalMinutes: 160,
    passingPercent: 80,
    weights: {
      verbal: 0.35,
      clerical: 0.25,
      numerical: 0.25,
      general_info: 0.15,
    },
  },
} as const;
