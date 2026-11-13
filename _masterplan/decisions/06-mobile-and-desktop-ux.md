# Decision 06: Mobile & Desktop UX Architecture

## Context
Examinees study across diverse environments: riding jeepneys or buses on a smartphone, on a lunch break, or sitting at a desk on a laptop. The interface must be fast, touch-friendly, responsive, and completely free of horizontal scrolling or awkward layout shifts.

## Decision

### 1. Responsive Layout Strategy

- **Mobile Viewport (320px – 768px):**
  - Minimum touch targets: **48px × 48px** for all buttons and multiple-choice options.
  - Persistent bottom navigation bar for core tabs: `Dashboard`, `Reviewer`, `Quiz`, `Mistake Vault`.
  - Full-screen distraction-free quiz mode with bottom action dock (`Flag`, `Previous`, `Next`).
- **Desktop Viewport (1024px+):**
  - Clean left sidebar navigation with dark/light mode toggle.
  - Split-screen layout for Reading Comprehension (Passage on the left, Question & Options on the right).
  - Expanded analytics dashboard with comparative subtest charts.

---

### 2. Collapsible Sticky Passage Card ("See More..." UX)

For Reading Comprehension (Professional) and Alphabetizing/Filing sets (Sub-Professional):
- On Mobile: The passage is housed in a sticky, collapsible accordion card at the top of the screen:
  > `[ 📖 Reading Passage: "The Civil Service Commission..." (Tap to Expand / Collapse) ]`
- By default, it displays the first 2 lines with a clean **"See more..."** toggle.
- When expanded, it scrolls smoothly within its own bounded container without pushing the multiple-choice options off the screen.
- On Desktop: Automatically unrolls into a side-by-side split screen.

---

### 3. The 67-Second Pacing Ring Indicator

To train examinees in real exam time management (190 mins / 170 items ≈ 67 seconds per question):
- A minimalist circular ring timer sits in the top corner of the question card:
  - **🟢 Green (0 – 50s):** Fast, optimal pace.
  - **🟡 Amber (50 – 70s):** Approaching time budget.
  - **🔴 Red Alert Pulse (> 75s):** Over budget warning (*"You are past 75s. Consider picking your best guess, flagging for review, and moving on."*)

---

### 4. The 50-Item Question Matrix Drawer (Quick Jump)

Instead of forcing users to paginate sequentially:
- A compact top-center badge displays: `[ Question 24 / 50 ▾ ]`.
- Tapping it triggers a sliding bottom drawer (mobile) or popover grid (desktop) displaying items 1 to 50:
  - ⚪ **Gray Circle:** Unanswered item.
  - 🔵 **Blue Circle:** Answered item.
  - 🚩 **Yellow Flag:** Flagged for revisit before submitting.
- 1-tap navigation directly to any question.

---

### 5. Option Elimination (Strike-Through Tool)

- In the real exam, test-takers physically cross out eliminated choices in the test booklet.
- In the app, each choice features a subtle `✕` icon. Tapping it applies a clean strike-through and dims the option, helping examinees visually narrow down to the best answer without accidentally selecting it.

---

### 6. Offline "Pack & Go" PWA Architecture

- **Service Worker & Manifest:** App is installable as a Progressive Web App (PWA) to the phone home screen.
- **Offline Quiz Caching:**
  - When on Wi-Fi, the learner can tap **"Download 50-Item Practice Pack"**.
  - Questions and options are stored in local **IndexedDB**.
  - The learner can take the quiz in airplane mode with full local timer and scoring.
  - Once back online, the app seamlessly posts the attempt payload and updates DynamoDB stats via background sync.

