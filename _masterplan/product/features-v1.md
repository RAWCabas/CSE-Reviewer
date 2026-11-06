# Features V1: CSE Reviewer & Adaptive Quizzer

## Master Feature Matrix

| ID | Feature | Description | Target User |
| :--- | :--- | :--- | :--- |
| **F-01** | **Cognito Auth & Sessions** | Email + Password registration with 6-digit email OTP. Daily password login with zero daily OTP friction. HttpOnly secure session cookie with silent background token refresh. | All |
| **F-02** | **Onboarding Diagnostic** | 20-item diagnostic baseline exam (5 items per subtest) taken upon first sign-up to establish baseline strengths/weaknesses. | Learner |
| **F-03** | **Interactive Reviewer** | Hierarchical taxonomy: Subject ➔ Topic ➔ Lesson. Includes formulas, mnemonics, and printable/viewable cheat sheets. | Learner |
| **F-04** | **Flashcard Flip Drills** | 2-minute active-recall flashcard mode for Vocabulary, Constitution articles, and RA 6713 norms of conduct. | Learner |
| **F-05** | **Multi-Mode Quiz Engine** | Supports Quick Sprint (15 items), Mini-Mock (50/45 items), Full Mock (170/165 items), Weakness Overdrive, and Topic Drills. | Learner |
| **F-06** | **Exam Tooling & Pacing** | 67-second pacing ring, 50-item question matrix drawer, collapsible "See more..." reading passage card, and choice strike-through tool. | Learner |
| **F-07** | **Scoring & CSC Benchmark** | Automatic grading against the official CSC 80.00% benchmark with subtest score breakdowns (Verbal, Numerical, Analytical/Clerical, Gen Info). | Learner |
| **F-08** | **Mistake Vault** | Automated error notebook. All missed questions are captured. Questions graduate out of the vault after 2 consecutive correct answers. | Learner |
| **F-09** | **AI Coach & Diagnostics** | Synthesizes numerical progress data into diagnostic strengths, weaknesses, trap explanations, and a 7-day personalized study roadmap. | Learner |
| **F-10** | **Admin PDF Ingestion** | Upload yearly CSC sample reviewer PDFs to S3. AI extracts lessons, passages, and questions into structured draft sets. | Admin |
| **F-11** | **Blind Double-Pass Verification** | AI solver re-solves numerical and logical items blindly without the answer key. Flags discrepancies (`mismatch_flagged`) for admin review. | Admin |
| **F-12** | **Admin Staging & Publishing** | Admin review table to edit, bulk-approve, or reject extracted items. 1-click activation of new yearly content sets and archiving of older sets. | Admin |
| **F-13** | **Mobile PWA & Offline Sync** | Installable PWA with IndexedDB local caching for taking 50-item quizzes offline with background score sync upon reconnecting. | Learner |
| **F-14** | **Data Privacy (RA 10173)** | Account deletion tool that purges Cognito identity, DynamoDB records, and S3 references upon user request. | Learner |

