# 🏛️ Philippine Civil Service Examination (CSE) Reviewer & Adaptive Quizzer

<div align="center">

![Next.js 15](https://img.shields.io/badge/Next.js-15.2-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?style=for-the-badge&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38bdf8?style=for-the-badge&logo=tailwind-css)
![PWA Ready](https://img.shields.io/badge/PWA-Mobile_%26_Desktop-green?style=for-the-badge)
![CSC Benchmark](https://img.shields.io/badge/CSC_Benchmark-80.00%25_Passing-amber?style=for-the-badge)

<p align="center">
  <b>A modern, mobile-first preparation suite for the Philippine Civil Service Commission (CSC) Career Service Examination (Professional & Sub-Professional).</b>
</p>

</div>

---

## ⚡ Core Highlights

```
                                 [ 🎯 CSE Reviewer Hub ]
                                            │
        ┌───────────────────────┬───────────┴───────────┬───────────────────────┐
        ▼                       ▼                       ▼                       ▼
  ⚡ Quick Sprints        🎯 Mini-Mocks          🃏 Active Flashcards    🛡️ Mistake Vault
  10 items • 12 mins      50 items • 60 mins     2-min SRS Leitner drill 2-strike graduation
  Commute mode            Official CSC Weights   Laws & Vocabulary       Automatic error log
```

- **⚖️ Evergreen Legal Bank:** Perpetual, high-yield questions on the **1987 Philippine Constitution**, **Republic Act No. 6713** (Code of Conduct & Ethical Standards), Human Rights, and Environmental Protection.
- **⏱️ 67-Second Circular Pacing Ring:** Real-time visual timekeeper scaled to actual exam constraints (170 items in 190 minutes ≈ 67s per item).
- **❌ Choice Strike-Through Elimination:** Cross out eliminated distractors (`✕`) to visually narrow down multiple choices.
- **📊 80.00% CSC Passing Gauge:** Live subtest breakdowns (Verbal, Numerical, Analytical, Gen Info) measured against the official Civil Service passing mark.
- **📱 Installable PWA (2-Mode):** Download as an app on your smartphone home screen, or run as a standalone desktop app on your laptop.

---

## 🏗️ Architectural Topology

```mermaid
flowchart TD
    User([Learner on Phone / Laptop]) --> Dashboard[Dashboard: Projected 80% Passing Gauge]
    
    Dashboard --> Sprints[10-Item Quickie Sprint: 12.5 mins]
    Dashboard --> MiniMock[50-Item Standard Mini-Mock: 60 mins]
    Dashboard --> Flashcards[2-Minute Flashcard Drill: Leitner Box 1-3]
    Dashboard --> Reviewer[Reviewer: Notes & Mnemonic Cheat Sheets]
    
    Sprints --> QuizRunner[Interactive Exam Runner: 67s Ring + 50-Item Drawer]
    MiniMock --> QuizRunner
    
    QuizRunner --> Grading[Instant Grading Engine: CSC 80% Benchmark]
    Grading --> MistakeVault[Mistake Vault: Missed Items Auto-Logged]
    MistakeVault --> Retake[Graduates out after 2 consecutive correct hits]
```

---

## 🚀 Quickstart Guide

### 1. Install Dependencies
```bash
npm install
```

### 2. Seed Evergreen Civil Service Content
```bash
npm run seed
```

### 3. Start Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📂 Project Directory Structure

```
CSE-Reviewer/
├── _masterplan/               # All 13 technical & architectural blueprints
├── .data/                     # In-memory local persistence store (zero cloud setup)
│   └── cse-db.json
├── src/
│   ├── app/
│   │   ├── page.tsx           # Dashboard with category readiness bars
│   │   ├── quiz/page.tsx      # Exam runner (67s ring, strike-through, matrix)
│   │   ├── flashcards/        # 2-minute active recall drills
│   │   ├── reviewer/          # Lesson notes & cheat sheets
│   │   ├── vault/             # Automated Mistake Vault
│   │   └── admin/             # Yearly PDF & notes ingestion console
│   ├── lib/schemas/           # Strict Zod domain contracts
│   ├── repositories/          # Data Access Layer (ICseRepository)
│   └── services/quiz-engine.ts# Quiz randomizer & scoring engine
└── scripts/seed.ts            # Evergreen Civil Service seed bank
```

---

<div align="center">
  <b>Built for examinees aiming for the Civil Service Commission Eligibility. 🇵🇭</b>
</div>
