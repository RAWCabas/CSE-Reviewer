# Folder Structure: CSE Reviewer

Strict separation of concerns matching the layered architecture:
`Page / Route Handler / Server Action` ➔ `Service Layer` ➔ `Repository Layer`. Nothing skips a layer.

```
cse-reviewer/
├── _masterplan/               # Blueprints, architectural decisions, and product specs
│   ├── architecture/          # Tech stack, folder structure
│   ├── data-structures/       # Domain types, DynamoDB single-table schema, access patterns
│   ├── decisions/             # Architectural Decision Records (ADRs 01 to 05)
│   └── product/               # Exam specs, feature scope, user journeys
├── .data/                     # Local file persistence for memory repository (gitignored)
│   └── cse-db.json
├── src/
│   ├── app/                   # Next.js App Router (Pages & API Handlers)
│   │   ├── (auth)/            # Auth routes: /login, /signup, /forgot-password
│   │   ├── (learner)/         # Learner portal: /dashboard, /reviewer, /quiz, /vault, /coach
│   │   │   ├── dashboard/     # Daily streak, exam countdown, quick study launcher
│   │   │   ├── reviewer/      # Subject/topic tree, lesson reader, cheat sheets
│   │   │   ├── quiz/          # Quiz setup, timed exam runner, 50-item drawer, score review
│   │   │   ├── mistake-vault/ # Active missed questions, retry drills, graduation progress
│   │   │   └── coach/         # AI diagnostic strengths, weaknesses, 7-day study plan
│   │   ├── admin/             # Admin console: /admin/upload, /admin/review, /admin/sets
│   │   ├── api/               # Server API route handlers
│   │   │   ├── auth/          # Login, signup, logout (sets/clears HttpOnly cookie)
│   │   │   ├── quiz/          # Create attempt, submit answer, grade exam
│   │   │   └── admin/         # PDF upload trigger, review staging approval
│   │   ├── layout.tsx         # Root layout with responsive bottom navigation on mobile
│   │   └── page.tsx           # Landing page / redirect to dashboard
│   ├── components/            # Reusable UI components
│   │   ├── ui/                # shadcn/ui accessible primitives (button, dialog, progress, etc.)
│   │   ├── quiz/              # QuestionCard, PacingRing, OptionButton, QuestionGridDrawer
│   │   ├── reviewer/          # LessonViewer, CheatSheetCard, BookmarkToggle
│   │   ├── progress/          # SubtestScoreBadge, PassingGauge, StreakFlame
│   │   └── admin/             # IngestionPipelineStatus, QuestionEditModal, MismatchAlert
│   ├── lib/
│   │   ├── schemas/           # Zod domain schemas (Single source of truth)
│   │   │   ├── content.ts     # ContentSet, Subject, Topic, Question, Option, Lesson, Passage
│   │   │   ├── user.ts        # User, RegisterInput, LoginInput, SessionPayload
│   │   │   ├── quiz.ts        # QuizAttempt, ShuffledQuestion, ScoreSummary, AttemptAnswer
│   │   │   ├── progress.ts    # TopicStat, MistakeEntry, DashboardStats
│   │   │   └── coach.ts       # CoachReport, WeaknessPoint, StudyDayPlan
│   │   ├── errors.ts          # AppError class with HTTP status code mappings
│   │   └── utils.ts           # Classnames, date helpers, number formatting
│   ├── repositories/          # Data Access Layer
│   │   ├── interface.ts       # ICseRepository abstraction
│   │   ├── memory.ts          # Local memory + .data/cse-db.json store
│   │   ├── dynamodb.ts        # Production DynamoDB single-table implementation
│   │   └── index.ts           # Factory choosing memory vs DynamoDB based on DATA_STORE
│   ├── services/              # Business Logic Layer
│   │   ├── auth.ts            # Registration, password hashing, HMAC session signing
│   │   ├── quiz-engine.ts     # Randomizer, option shuffling by ID, passage grouping, grading
│   │   ├── progress.ts        # Subtest rating calculator (CSC 80% rule), mistake tracker
│   │   ├── ai-service.ts      # LLM integration (Bedrock/Gemini) for ingestion & coaching
│   │   └── ingestion.ts       # PDF parsing, blind solver verification, staging manager
│   └── middleware.ts          # Server-side auth guard & role-based route protection
├── tests/
│   ├── unit/                  # Vitest: Quiz scoring, auth sessions, randomizer integrity
│   └── e2e/                   # Playwright: End-to-end exam taking and mistake graduation
├── public/                    # PWA icons, manifest.json
└── package.json
```

