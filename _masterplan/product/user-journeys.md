# User Journeys: Learner & Admin

## 1. Learner Journey

```mermaid
flowchart TD
    Start([User visits App]) --> Register[Sign Up: Email, Password, Name, Level]
    Register --> OTP[Cognito sends 6-digit Email Verification Code]
    OTP --> Verify[User enters Code ➔ Account Confirmed]
    Verify --> Diagnostic[Take 20-Item Diagnostic Baseline Exam]
    Diagnostic --> BaselineResults[Instant Subtest Readiness Report]
    BaselineResults --> Dashboard[Learner Dashboard]
    
    Dashboard --> StudyChoice{Choose Activity}
    
    StudyChoice -->|Read & Memorize| Reviewer[Reviewer: Lessons + Flashcard Flip]
    StudyChoice -->|Daily Practice| MiniMock[50-Item Mini-Mock: 60 mins]
    StudyChoice -->|Quick Commute| Sprint[15-Item Sprint: 18 mins]
    StudyChoice -->|Fix Errors| Vault[Mistake Vault: Retake Missed Questions]
    StudyChoice -->|AI Guidance| Coach[AI Coach: Strengths, Weaknesses, Study Plan]
    
    MiniMock --> Grading[Instant Grading: 80% Benchmark + Subtest Breakdown]
    Grading --> UpdateVault[Missed Questions automatically sent to Vault]
    Grading --> Dashboard
```

---

## 2. Admin Journey (Yearly Reviewer Update)

```mermaid
flowchart TD
    AdminLogin[Admin Logs in via Cognito] --> Console[Admin Portal: /admin]
    Console --> Upload[Upload New Yearly CSC Sample Reviewer PDF to S3]
    Upload --> IngestionJob[Bedrock/Gemini Extraction: Lessons, Passages, Questions]
    IngestionJob --> BlindSolver[Blind AI Solver: Independently Solves Math & Logic]
    
    BlindSolver --> CheckDiscrepancy{Did AI Answer match PDF Key?}
    CheckDiscrepancy -->|No| Flagged[Mark Status: mismatch_flagged]
    CheckDiscrepancy -->|Yes| Staged[Mark Status: needs_review]
    
    Flagged --> StagingTable[Admin Staging Review Screen]
    Staged --> StagingTable
    
    StagingTable --> EditApprove[Admin Inspects Flagged Items, Edits & Approves]
    EditApprove --> Publish[Admin Activates Content Set]
    Publish --> LiveBank[Available immediately to all learners in Review & Quiz modes]
```

