# Decision 01: AI Ingestion & Curation vs. Real-Time Generation

## Context
The application requires quiz questionnaires and sequences to be dynamically provided based on reviewer PDFs uploaded yearly by the admin.
We evaluated two approaches:
1. **Real-time LLM generation:** Calling Bedrock/Gemini to generate 20 to 170 new questions on-the-fly when a user clicks "Start Quiz".
2. **AI Ingestion + Double-Pass Blind Verification + Adaptive Algorithmic Assembly:** Pre-extracting and verifying questions upon admin PDF upload, staging them in an approved pool, and dynamically assembling test sets at runtime.

## Decision
We adopt **Approach 2 (AI Ingestion & Adaptive Assembly)**:
1. When an admin uploads a CSC reviewer PDF, an offline ingestion pipeline parses text/pages and uses Bedrock/Gemini to extract lessons, passages, questions, options, and explanations into structured draft items.
2. An automated AI solver re-solves numerical and logical questions blindly (without access to the key). If the solver's answer disagrees with the stated key, the item is tagged `mismatch_flagged` for immediate admin inspection.
3. Live quiz questionnaires are assembled instantly (< 100ms) by an adaptive selection engine that respects CSC exam weights, excludes recently seen questions, and weights weak topics.
4. AI is invoked on-demand in the UI for:
   - **Post-Quiz Question Explainer:** "Explain why my answer was wrong in simple terms and why Option B was a trap."
   - **AI Coach Diagnostic:** Synthesizing user statistics into personalized recommendations.

## Consequences
- **User Experience:** Zero waiting time when clicking "Start Quiz" (eliminates 20–40s generation lag).
- **Correctness:** Eliminates arithmetic hallucinations and false law citations from reaching examinees.
- **Cost:** Dramatically reduces LLM token consumption by >95% compared to on-demand quiz generation.

