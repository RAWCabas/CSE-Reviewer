# Tech Stack: CSE Reviewer & Adaptive Quizzer

## Core Technologies & Tooling

| Layer | Selection | Justification |
| :--- | :--- | :--- |
| **Runtime** | Node 22+ LTS, npm | Standard LTS runtime supported natively on AWS Amplify Hosting, App Runner, and CI/CD pipelines. |
| **Language** | TypeScript (Strict mode) | Absolute type safety across schemas, API contracts, database records, and UI components. |
| **Framework** | Next.js 15+ (App Router, React 19) | Server components, Server Actions, API route handlers, and PWA capabilities unified in one repository. |
| **Styling & UI** | Tailwind CSS + `shadcn/ui` + `lucide-react` | Accessible, clean UI with touch-first design, 48px+ tap targets, and no heavy UI-kit lock-in. |
| **Validation** | Zod (v3/v4) | Single source of truth. Every domain type and API payload is parsed and inferred with Zod. |
| **Database** | Amazon DynamoDB | Low-latency, zero-idle-cost AWS serverless NoSQL database. Single-table design optimized for sub-15ms queries. |
| **Local Dev Store** | In-Memory Repository with `.data/cse-db.json` | Enables instant local development and offline automated unit testing without AWS credentials or Docker. |
| **Authentication** | Server-Authoritative `HttpOnly` Cookies | Eliminates client-side token drift, session desynchronization, and back-button history leaks. |
| **AI Integration** | Amazon Bedrock / Gemini API (`IAIService`) | Modular AI adapter for PDF ingestion, blind math verification, AI Coaching, and trap explanations. |
| **File Storage** | Amazon S3 | Private bucket for uploaded CSC sample reviewer PDFs and question diagram images. |
| **Testing** | Vitest + React Testing Library + Playwright | Unit testing for scoring algorithms and randomizer integrity; E2E testing for full quiz workflows. |

## Key Scripts (Planned)

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "check": "npm run lint && npm run typecheck && npm run test",
    "seed": "tsx scripts/seed.ts"
  }
}
```

