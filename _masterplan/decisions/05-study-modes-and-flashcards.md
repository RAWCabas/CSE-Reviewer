# Decision 05: Study Modes, Flashcards & Balanced Syllabus Quotas

## Context
Examinees have different time budgets and cognitive needs during preparation. Forcing users into long 3-hour tests causes study burnout. Additionally, examinees need both deep conceptual study (reading) and rapid active-recall drills (flashcards). Furthermore, focusing on weaknesses must never lead to neglecting the other mandatory CSC exam subjects.

## Decision

### 1. Flexible Study & Practice Modes

| Mode | Length | Time Limit | Target Use Case |
| :--- | :--- | :--- | :--- |
| **Diagnostic Baseline** | 20 items (5 per subtest) | 25 mins | Mandatory upon registration; immediately populates baseline strengths/weaknesses. |
| **Quick Commute Sprint** | 15 items | 18 mins | Designed for mobile use during commutes or lunch breaks. |
| **Standard Mini-Mock** | 50 items (Prof) / 45 items (Sub-Prof) | 60 mins / 50 mins | Primary daily practice exam; perfectly scaled to official CSC subject proportions. |
| **Full Mock Simulation** | 170 items (Prof) / 165 items (Sub-Prof) | 190 mins / 160 mins | Comprehensive simulation of actual exam endurance (optional weekend benchmark). |
| **Weakness Overdrive** | 20 items | 25 mins / Untimed | Drills questions from the user's lowest-accuracy topics. |
| **Mistake Vault Drill** | 15–20 items | Untimed | Retries questions previously missed; questions graduate after 2 consecutive correct answers. |

---

### 2. Reviewer Mode: Lesson Notes + Flashcard Flip

Reviewer Mode is structured into a clean study hierarchy:
`Subject ➔ Topic ➔ Study Screen`

```
Reviewer Screen
├── Tab A: "Lesson Notes"
│   └── In-depth explanations, formulas, rules of conduct, examples, and mnemonic cheat sheets.
├── Tab B: "Flashcards"
│   └── 2-minute active recall drill (Front: term/law/word ➔ Tap to Flip ➔ Back: definition & example).
│   └── Action: Swipe Right ("Mastered") or Swipe Left ("Review Again").
└── Bottom Action Bar:
    └── "Take 15-Item Topic Quiz" (Transitions seamlessly into a targeted practice quiz).
```

---

### 3. Balanced Syllabus Hard Quotas (Never Neglecting Other Subjects)

Under Philippine Civil Service rules, a candidate fails if any single subtest falls below standard. Therefore, our adaptive selection engine enforces strict syllabus floors:

```
Mini-Mock Exam (50 items total - Professional Level)
├── Verbal Ability: 18 items (36%) [Vocabulary, Grammar, Reading Comp]
├── Analytical Ability: 13 items (26%) [Syllogisms, Logic, Analogies]
├── Numerical Ability: 13 items (26%) [Fractions, Word Problems, Series]
└── General Information: 6 items (12%) [1987 Constitution, RA 6713, Human Rights]
```

**How Weakness Weighting Operates:**
If a learner is weak in *Fractions & Decimals*, the engine **never reduces the Verbal or General Information items**. Instead, within the 13 *Numerical* items, it increases the proportion of *Fractions* (e.g. 5 items instead of 2) while reducing topics the user has already mastered. This guarantees comprehensive multi-subject coverage while aggressively repairing weak areas.

