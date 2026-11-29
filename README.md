# 🏛️ Philippine Civil Service Examination (CSE) Reviewer

<div align="center">

![Next.js 15](https://img.shields.io/badge/Next.js-15.2-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?style=for-the-badge&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38bdf8?style=for-the-badge&logo=tailwind-css)
![AWS Cognito + DynamoDB + Bedrock](https://img.shields.io/badge/AWS-Cognito_%7C_DynamoDB_%7C_S3_%7C_Bedrock-ff9900?style=for-the-badge&logo=amazonaws)

<p align="center">
  <b>A plain-language, mobile-first study app for the Philippine Civil Service Commission (CSC) Career Service Examination (Professional & Sub-Professional).</b>
</p>

</div>

---

## ✨ What This App Does

1. **Dashboard (`/`)** — Shows one clear `"What should I do today?"` recommendation card (`Take your first practice exam`, `Fix your mistakes`, or `Practice your weakest subject`), your score so far against the **80% passing score**, and your progress by subject with plain-language labels (`On track`, `Getting there`, `Needs practice`, `Not started`).
2. **Study Feed (`/feed`)** — Reel-style scroll-snap study cards (`Quick fact`, `Mini quiz`, `Worked example`, `Word of the day`, `Memory trick`) made from uploaded reviewer notes and PDFs. Supports subject tabs (`For You`, `Verbal`, `Analytical`, `Numerical`, `General Information`), `Save` list, `Got it` / `Show me again later`, `Quiz me on this`, and `Report a problem`.
3. **Flashcards (`/flashcards`)** — One card per subject showing how many cards are due today (`dueAt <= now` plus up to 10 new cards per subject per day). Tap or press `Space` to flip, then choose **`I knew it`**, **`Almost`**, or **`Not yet`** (hidden 5-box spaced repetition: same day, 1d, 3d, 7d, 14d).
4. **Exam Terminal (`/quiz`)** — Choose first (`Quickie` 10 questions / 10 mins, `Standard` 50 questions / 50 mins, or `Vault Recovery` up to 20 questions), confirm on the **`Start Exam`** screen, and run with a single whole-exam countdown (`endsAt = startedAt + questionCount * 60s`) that survives page refreshes, phone locks, and closed tabs.
5. **Mistake Vault (`/vault`)** — Every wrong or unanswered exam question goes here automatically and clears after **2 right answers in a row** during Vault Recovery.
6. **Law & Syllabus Codex (`/reviewer`)** — Reference notes and study guides for Civil Service subjects.
7. **Admin Console (`/admin`)** — Hidden from learners (returns `404 Not Found` unless the verified Cognito JWT has `cognito:groups` containing `admin`). Upload `.pdf`, `.txt`, `.md`, or `.docx` files to private S3, extract paragraph chunks, and let **Amazon Bedrock** (`apac.amazon.nova-lite-v1:0` primary with automatic fallback to `anthropic.claude-3-5-haiku-20241022-v1:0`) generate and blind-verify questions, flashcards, and Study Feed cards.

---

## 🏗️ Architecture & Layers

Strict layered architecture (`Page / API Route → Service → Repository → DynamoDB`):

- **Single Source of Truth Schemas:** `src/lib/schemas/schema.ts` (Zod schemas + `z.infer` types for all 13 DynamoDB tables and wire payloads).
- **Config:** `src/lib/config.ts` (sole reader of `process.env`).
- **Repositories:** `src/repositories/` (`DynamoDbCseRepository` for AWS DynamoDB and `MemoryCseRepository` for local development & tests).
- **Services:**
  - `src/services/auth-service.ts` — Cognito sign-up, email code confirmation, sign-in, password reset, and account deletion.
  - `src/services/data-service.ts` — Dashboard stats, Mistake Vault details, and Section 12 entity operations.
  - `src/services/file-reader-service.ts` — Private S3 upload, `.pdf`/`.txt`/`.md`/`.docx` extraction, paragraph chunking, and `<untrusted_source_data>` wrapping.
  - `src/services/ai-generation-service.ts` — Bedrock multi-angle generation, SHA-256 deduplication, second-pass blind solver check, 2-report hold threshold, and daily/monthly caps.
  - `src/services/quiz-engine.ts` — Exam chooser, whole-exam timer (`endsAt - now`), unseen-first randomizer, passage-group contiguity, option-ID grading, and 2-streak vault graduation.
  - `src/services/flashcard-service.ts` — Hidden 5-box scheduler and daily subject queues.
  - `src/services/study-feed-service.ts` — Unseen-first reel batching, saved list, and daily streak counter.

---

## 🚀 Local Quickstart

```bash
# 1. Install dependencies
npm install

# 2. Run TypeScript check and Vitest suite
npx tsc --noEmit
npx vitest run

# 3. Start local development server (uses local store by default)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## ☁️ Environment Variables (AWS Amplify / Production)

Configure these in **AWS Amplify Hosting → Environment variables** (or `.env.local` for local AWS testing):

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `AWS_REGION` | AWS Region for Cognito, DynamoDB, S3, and Bedrock | `ap-southeast-2` |
| `DATA_STORE` | Set to `dynamo` in production to use AWS DynamoDB | `dynamo` |
| `COGNITO_USER_POOL_ID` | Amazon Cognito User Pool ID | `ap-southeast-2_xxxxxxxxx` |
| `COGNITO_CLIENT_ID` | Amazon Cognito App Client ID (public client, no secret) | `xxxxxxxxxxxxxxxxxxxxxxxxxx` |
| `S3_BUCKET_UPLOADS` | Private S3 bucket name for admin study files | `cse-reviewer-uploads-private` |
| `BEDROCK_MODEL_ID` | Primary Bedrock model ID | `apac.amazon.nova-lite-v1:0` |
| `BEDROCK_FALLBACK_MODEL_ID` | Automatic fallback Bedrock model ID | `anthropic.claude-3-5-haiku-20241022-v1:0` |
| `SECONDS_PER_ITEM` | Seconds allocated per exam question | `60` |
| `DAILY_GENERATION_LIMIT` | Max AI items generated per day | `200` |
| `MONTHLY_GENERATION_LIMIT` | Max AI items generated per month | `3000` |

### Section 12 DynamoDB Tables (13 Tables in `ap-southeast-2`)

| Table Name | Partition Key (PK) | Sort Key (SK) | GSI |
| :--- | :--- | :--- | :--- |
| `cse-users` | `userId` (S) | — | — |
| `cse-resources` | `resourceId` (S) | — | — |
| `cse-chunks` | `resourceId` (S) | `chunkIndex` (N) | — |
| `cse-questions` | `questionId` (S) | — | `byCategoryStatus` (PK: `category`, SK: `statusTopicId`) |
| `cse-passages` | `passageId` (S) | — | — |
| `cse-flashcards` | `cardId` (S) | — | `byCategoryStatus` (PK: `category`, SK: `statusCardId`) |
| `cse-feed-cards` | `cardId` (S) | — | `byCategoryStatus` (PK: `category`, SK: `statusCardId`) |
| `cse-attempts` | `userId` (S) | `startedAtAttemptId` (S) | — |
| `cse-seen` | `userId` (S) | `questionId` (S) | — |
| `cse-vault` | `userId` (S) | `questionId` (S) | — |
| `cse-flashcard-progress` | `userId` (S) | `cardId` (S) | `byUserDueAt` (PK: `userId`, SK: `dueAtCardId`) |
| `cse-feed-progress` | `userId` (S) | `cardId` (S) | — |
| `cse-generation-jobs` | `jobId` (S) | — | — |
