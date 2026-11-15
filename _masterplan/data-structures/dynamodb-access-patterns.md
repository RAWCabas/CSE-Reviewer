# DynamoDB Single-Table Design & Access Patterns

## Table Configuration

- **Table Name:** `cse-main`
- **Billing Mode:** Pay-per-request (On-Demand, zero idle cost)
- **Primary Keys:**
  - Partition Key (`PK`): `string`
  - Sort Key (`SK`): `string`
- **Global Secondary Index 1 (GSI1):** Inverted / Status Index
  - `GSI1PK`: `string`
  - `GSI1SK`: `string`

---

## Entity Mapping Table

| Entity | `PK` | `SK` | `GSI1PK` | `GSI1SK` | Key Attributes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ContentSet** | `CONTENT#<contentSetId>` | `METADATA` | `STATUS#<status>` | `YEAR#<year>` | `name`, `level`, `sourceFiles` |
| **Subject** | `SUBJECT#<subjectId>` | `METADATA` | `SUBJECTS` | `<order>` | `name`, `description` |
| **Topic** | `TOPIC#<topicId>` | `METADATA` | `SUBJECT#<subjectId>` | `<order>` | `name`, `subjectId` |
| **Topic Question Manifest** | `TOPIC#<topicId>` | `MANIFEST#<level>` | - | - | `questionIds: string[]` (for rapid O(1) random sampling) |
| **Question** | `QUESTION#<questionId>` | `DATA` | `TOPIC#<topicId>` | `STATUS#<status>` | `text`, `options`, `correctOptionId`, `explanation`, `trapExplanation` |
| **Passage** | `PASSAGE#<passageId>` | `DATA` | `TOPIC#<topicId>` | `METADATA` | `text`, `title`, `sourcePage` |
| **Lesson** | `LESSON#<lessonId>` | `DATA` | `TOPIC#<topicId>` | `<order>` | `title`, `body`, `cheatSheet` |
| **User** | `USER#<userId>` | `PROFILE` | `EMAIL#<email>` | `METADATA` | `email`, `passwordHash`, `role`, `displayName`, `preferredLevel` |
| **User Stat** | `USER#<userId>` | `STAT#<topicId>` | - | - | `totalAnswered`, `totalCorrect`, `accuracyPercentage`, `avgTimeSeconds` |
| **Quiz Attempt** | `USER#<userId>` | `ATTEMPT#<attemptId>` | `ATTEMPTS` | `<startedAt>` | `quizType`, `questions`, `status`, `score` |
| **Attempt Answer** | `ATTEMPT#<attemptId>` | `ANSWER#<questionId>` | - | - | `chosenOptionId`, `isCorrect`, `timeSpentSeconds`, `flaggedForReview` |
| **Mistake Vault Entry** | `USER#<userId>` | `MISTAKE#<questionId>` | `MISTAKES#<userId>` | `<status>#<lastAttemptedAt>` | `failureCount`, `consecutiveCorrect`, `status` |

---

## High-Frequency Access Patterns & Cost Optimization

| # | Access Pattern | Method | Key Condition | RCU Cost |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Verify User Login** | `Query` on GSI1 | `GSI1PK = EMAIL#<email>` | 1 RCU |
| 2 | **Assemble Random Quiz (50 items)** | `GetItem` on Manifest + `BatchGetItem` | Reads 4 topic manifests, picks 50 IDs, executes single `BatchGetItem` for full question details | ~2-3 RCU (Zero table scans) |
| 3 | **Fetch Active Attempt** | `GetItem` | `PK = USER#<userId>, SK = ATTEMPT#<attemptId>` | 1 RCU |
| 4 | **Grade Quiz & Record Stats** | `TransactWriteItems` | Updates attempt status, increments `STAT#<topicId>`, updates `MISTAKE#<questionId>` | Atomically executed |
| 5 | **Fetch Mistake Vault** | `Query` on GSI1 | `GSI1PK = MISTAKES#<userId> AND begins_with(GSI1SK, 'active#')` | 1 RCU |
| 6 | **Dashboard Summary** | `Query` | `PK = USER#<userId> AND begins_with(SK, 'STAT#')` | 1 RCU |

> [!TIP]
> **Why this design is ultra-efficient:** Instead of running full table scans across thousands of questions, each topic maintains a small `MANIFEST` containing an array of approved question IDs. The quiz randomizer reads this manifest in a single read (1 RCU), picks random IDs using Fisher-Yates, and uses `BatchGetItem` to fetch exactly the 15 or 50 questions needed.

