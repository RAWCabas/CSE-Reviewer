# DynamoDB Multi-Table Design & Access Patterns (Revision Brief 01 — Section 12)

All tables use Amazon DynamoDB with **On-Demand (`PAY_PER_REQUEST`)** billing in `ap-southeast-2`. Table names are configured via environment variables and prefixed with `cse-`.

---

## 1. Tables & Primary Keys

| Env Var | Default Table Name | Partition Key (`PK`) | Sort Key (`SK`) | GSI Name | GSI Keys (`PK` / `SK`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `DDB_TABLE_USERS` | `cse-users` | `userId` (`S`) | — | — | — |
| `DDB_TABLE_RESOURCES` | `cse-resources` | `resourceId` (`S`) | — | — | — |
| `DDB_TABLE_CHUNKS` | `cse-chunks` | `resourceId` (`S`) | `chunkIndex` (`N`) | — | — |
| `DDB_TABLE_QUESTIONS` | `cse-questions` | `questionId` (`S`) | — | `byCategoryStatus` | `categoryStatus` (`${category}#${status}`) / `topic` |
| `DDB_TABLE_PASSAGES` | `cse-passages` | `passageId` (`S`) | — | — | — |
| `DDB_TABLE_FLASHCARDS` | `cse-flashcards` | `cardId` (`S`) | — | `byCategoryStatus` | `categoryStatus` (`${category}#${status}`) / `topic` |
| `DDB_TABLE_FEED_CARDS` | `cse-feed-cards` | `cardId` (`S`) | — | `byCategoryStatus` | `categoryStatus` (`${category}#${status}`) / `topic` |
| `DDB_TABLE_ATTEMPTS` | `cse-attempts` | `userId` (`S`) | `startedAtAttemptId` (`S`) | — | — |
| `DDB_TABLE_SEEN` | `cse-seen` | `userId` (`S`) | `questionId` (`S`) | — | — |
| `DDB_TABLE_VAULT` | `cse-vault` | `userId` (`S`) | `questionId` (`S`) | — | — |
| `DDB_TABLE_FLASHCARD_PROGRESS` | `cse-flashcard-progress` | `userId` (`S`) | `cardId` (`S`) | `byUserDueAt` | `userId` / `dueAt` |
| `DDB_TABLE_FEED_PROGRESS` | `cse-feed-progress` | `userId` (`S`) | `cardId` (`S`) | — | — |
| `DDB_TABLE_GENERATION_JOBS` | `cse-generation-jobs` | `jobId` (`S`) | — | — | — |

---

## 2. Core Access Patterns

1. **Draw Live Questions for a Category (Unseen First):**
   - Query `cse-questions` on GSI `byCategoryStatus` where `categoryStatus = "${category}#live"` (optionally filtered by `topic` and `track`).
   - Query `cse-seen` where `userId = :sub` to partition candidates into unseen vs. seen, preferring unseen items first.
2. **Fetch Today's Due Flashcards for a Learner:**
   - Query `cse-flashcard-progress` on GSI `byUserDueAt` where `userId = :sub AND dueAt <= :nowIso`.
   - Supplement with up to `10` unseen `live` flashcards per category from `cse-flashcards` (`byCategoryStatus = "${category}#live"`).
3. **Fetch Study Feed Batch for a Learner:**
   - Query `cse-feed-cards` on GSI `byCategoryStatus` where `categoryStatus = "${category}#live"`.
   - Filter/order against `cse-feed-progress` (`userId = :sub`) so unseen and `"again"` cards appear first.
4. **Resume or Timeout Active Exam Attempt:**
   - Query `cse-attempts` for `userId = :sub` (latest `in_progress` attempt).
   - Compute remaining time strictly as `endsAt - now`. If `now >= endsAt`, transition status to `timed_out`.
   - Reject answer submissions arriving after `endsAt + 5000ms`.
5. **Retire All Items When a Resource File is Removed:**
   - Update all `cse-questions`, `cse-flashcards`, and `cse-feed-cards` with matching `resourceId` to `status = "retired"` and delete `cse-chunks` for `resourceId`.
