# Decision 03: Quiz Randomizer & Grading Integrity

## Context
Examinees often memorize answer keys by letter position (e.g. "Question 5 is C") rather than understanding the underlying concept. Furthermore, refreshing a browser or losing internet connection mid-exam must never reset or re-shuffle an active test attempt.

## Decision
1. **Option Identifiers:** All options are assigned immutable IDs (`opt_xxxx`). The question's `correctOptionId` stores this ID.
2. **Display Shuffling:** When generating a quiz attempt, options are shuffled per question, but the question references options by ID. Grading is computed as `answer.chosenOptionId === question.correctOptionId`.
3. **Attempt Snapshot Freezing:** Once `QuizAttempt` is created, the exact question list, display order, and shuffled option sequences are frozen in the attempt record. Resuming an attempt or refreshing the browser restores the exact same test paper.
4. **Passage Group Integrity:** Questions linked by `passageId` (e.g., Reading Comprehension) are shuffled as a cohesive unit. The passage block and its dependent questions are always displayed together without interleaving unrelated questions.

