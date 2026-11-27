# Domain Types & Zod Schemas (Revision Brief 01 — Section 12)

Single source of truth. Every entity, enum, table record, and API error shape is defined once via Zod in [`src/lib/schemas/schema.ts`](../../src/lib/schemas/schema.ts) and inferred with `z.infer`. No type is declared by hand in a page, route, component, or test.

---

## 1. Confirmed Owner Decisions (`[DECIDE]` & `[VERIFY]` Locked)

| Item | Confirmed Decision |
| :--- | :--- |
| **Sign-up Mode** | Open sign-up (Name, Email, Password, 6-digit email verification code). MFA enabled for the admin account in Cognito. |
| **Admin Role Source** | Strictly from Cognito group `admin` (`cognito:groups` in verified JWT). Never stored in `cse-users`. Non-admin requests to `/admin/*` and `/api/admin/*` return `404 Not Found`. |
| **AI Publishing Rule** | Automatic (`auto-live`): items passing the second-pass blind verification check become `live` automatically; items failing the check become `held` (*Needs checking*). |
| **Learner Reports & Top-up** | Pull item to `held` after `2` learner reports (`REPORT_THRESHOLD = 2`). Auto-top-up background job triggers when unseen `live` questions for a category fall below `30` (`POOL_LOW_WATERMARK = 30`). |
| **Exam Timer & Grace** | `SECONDS_PER_ITEM = 60` (Quickie: 10 items / 10 mins; Standard: 50 items / 50 mins; Vault Recovery: `count * 60s`). Server grace window: `5` seconds (`ANSWER_GRACE_SECONDS = 5`) after `endsAt`. |
| **Study Quotas** | Vault Recovery: up to `20` items. Daily Study Feed goal: `15` cards/day. Flashcards: due cards (`dueAt <= now`) + up to `10` new cards per category per day. |
| **Accepted Upload Formats** | `.pdf`, `.txt`, `.md`, and `.docx`. |
| **AWS Region & Bedrock Model** | `AWS_REGION = ap-southeast-2`. Default `BEDROCK_MODEL_ID = apac.amazon.nova-lite-v1:0` (with `anthropic.claude-3-5-haiku-20241022-v1:0` supported in the same single AI module). |
| **Hosting** | AWS Amplify Hosting (same architecture as Fitme). |
| **Tracks, Categories & Weights** | Professional (`170 questions · 190 minutes · pass at 80%`), Sub-Professional (`165 questions · 160 minutes · pass at 80%`). Categories: `verbal` (35%), `analytical` (25% Prof), `clerical` (25% Sub-Prof), `numerical` (25%), `general_info` (15%). |
| **Sidebar Footer & Codex** | Remove `"CSC Standard / Evergreen v2026"` box from sidebar footer. Keep Law & Syllabus Codex as-is for now. |

---

## 2. Enums

- `category`: `"verbal"` | `"analytical"` | `"numerical"` | `"general_info"` | `"clerical"`
- `track`: `"professional"` | `"subprofessional"`
- `questionStatus`: `"live"` | `"held"` | `"retired"`
- `difficulty`: `"easy"` | `"medium"` | `"hard"`
- `examMode`: `"quickie"` | `"standard"` | `"vault_recovery"`
- `attemptStatus`: `"in_progress"` | `"submitted"` | `"timed_out"`
- `fileStatus`: `"uploaded"` | `"reading"` | `"ready"` | `"failed"`
- `feedKind`: `"quick_fact"` | `"mini_quiz"` | `"worked_example"` | `"word_of_the_day"` | `"memory_trick"`
- `feedState`: `"seen"` | `"saved"` | `"again"`
- `generationKind`: `"question"` | `"flashcard"` | `"feed_card"`
- `jobStatus`: `"queued"` | `"running"` | `"done"` | `"failed"`

---

## 3. Entity Shapes (13 Tables)

### 3.1 `cse-users` (`CseUser`)
- **PK:** `userId` (Cognito `sub`)
- **Fields:** `userId`, `displayName`, `track`, `dailyGoal` (default `15`), `streakDays`, `lastActiveDate` (`YYYY-MM-DD`), `createdAt` (ISO UTC).
- **Security Invariant:** Role is **never** stored here; it comes only from the Cognito `admin` group.

### 3.2 `cse-resources` (`CseResource`)
- **PK:** `resourceId`
- **Fields:** `resourceId`, `title`, `fileName`, `s3Key`, `category` (`Category | null`, where `null` = Let AI decide), `status` (`FileStatus`), `errorMessage?`, `pageCount?`, `uploadedBy`, `createdAt`.

### 3.3 `cse-chunks` (`CseChunk`)
- **PK / SK:** `resourceId` / `chunkIndex` (`number`)
- **Fields:** `resourceId`, `chunkIndex`, `text`, `category`, `topic`, `tokenCount`.

### 3.4 `cse-questions` (`CseQuestion`)
- **PK:** `questionId`
- **Fields:** `questionId`, `category`, `topic`, `track`, `stem`, `passageId?`, `options` (`4 × { id, text }`), `correctOptionId`, `explanation`, `difficulty`, `angle`, `sourceChunkId`, `resourceId`, `textHash`, `status` (`QuestionStatus`), `reportCount`, `createdAt`.

### 3.5 `cse-passages` (`CsePassage`)
- **PK:** `passageId`
- **Fields:** `passageId`, `text`, `category`, `topic`, `sourceChunkId`.

### 3.6 `cse-flashcards` (`CseFlashcard`)
- **PK:** `cardId`
- **Fields:** `cardId`, `category`, `topic`, `front`, `back`, `sourceChunkId`, `textHash`, `status` (`QuestionStatus`), `createdAt`.

### 3.7 `cse-feed-cards` (`CseFeedCard`)
- **PK:** `cardId`
- **Fields:** `cardId`, `category`, `topic`, `kind` (`FeedKind`), `title`, `body`, `quiz?` (`{ stem, options[], correctOptionId, explanation }`), `sourceChunkId`, `textHash`, `status` (`QuestionStatus`), `reportCount`, `createdAt`.

### 3.8 `cse-attempts` (`CseAttempt`)
- **PK / SK:** `userId` / `startedAtAttemptId` (`${startedAt}#${attemptId}`)
- **Fields:** `userId`, `attemptId`, `startedAtAttemptId`, `mode` (`ExamMode`), `track` (`Track`), `category?`, `questions` (ordered list of `{ questionId, optionOrder: string[] }`), `answers` (map `questionId -> { chosenOptionId: string | null, flagged: boolean }`), `secondsPerItem` (default `60`), `startedAt`, `endsAt`, `submittedAt?`, `status` (`AttemptStatus`), `score?`, `perCategory?`.

### 3.9 `cse-seen` (`CseSeen`)
- **PK / SK:** `userId` / `questionId`
- **Fields:** `userId`, `questionId`, `lastSeenAt`, `timesSeen`.

### 3.10 `cse-vault` (`CseVaultEntry`)
- **PK / SK:** `userId` / `questionId`
- **Fields:** `userId`, `questionId`, `missedAt`, `correctStreak`, `graduated` (`boolean`, `true` after 2 correct in a row in Vault Recovery).

### 3.11 `cse-flashcard-progress` (`CseFlashcardProgress`)
- **PK / SK:** `userId` / `cardId`
- **Fields:** `userId`, `cardId`, `box` (`1..5`), `dueAt` (ISO UTC).

### 3.12 `cse-feed-progress` (`CseFeedProgress`)
- **PK / SK:** `userId` / `cardId`
- **Fields:** `userId`, `cardId`, `state` (`"seen" | "saved" | "again"`), `updatedAt` (ISO UTC).

### 3.13 `cse-generation-jobs` (`CseGenerationJob`)
- **PK:** `jobId`
- **Fields:** `jobId`, `resourceId`, `kind` (`"question" | "flashcard" | "feed_card"`), `requested`, `created`, `held`, `status` (`JobStatus`), `errorMessage?`, `createdAt`.

---

## 4. Wire Error Contract

All API errors return:
```json
{ "error": "<one plain sentence>" }
```
with the appropriate HTTP status code.
