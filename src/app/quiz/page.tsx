"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  LayoutGrid,
  X,
  Sparkles,
  TrendingUp,
  EyeOff,
  Eye,
  Zap,
  Layers,
  ShieldAlert,
  ArrowRight,
} from "lucide-react";
import { QuizAttempt, ShuffledQuestion } from "@/lib/schemas/quiz";

const SUBJECT_LABELS: Record<string, string> = {
  verbal: "Verbal Ability",
  analytical: "Analytical Ability",
  numerical: "Numerical Ability",
  gen_info: "General Information",
  clerical: "Clerical Operations",
};

function QuizRunner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const quizType = searchParams.get("type") || "sprint";
  const subjectFilter = searchParams.get("subject") || undefined;

  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  // User interaction states
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [eliminatedOptions, setEliminatedOptions] = useState<Record<string, Set<string>>>({});

  // Pacing & Timing
  const [totalSecondsElapsed, setTotalSecondsElapsed] = useState(0);
  const [questionSeconds, setQuestionSeconds] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // Initialize attempt
  useEffect(() => {
    setLoading(true);
    let preferredLevel: "professional" | "subprofessional" = "professional";
    try {
      const saved = localStorage.getItem("cse_preferred_level");
      if (saved === "professional" || saved === "subprofessional") {
        preferredLevel = saved;
      }
    } catch {}

    fetch("/api/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quizType,
        level: preferredLevel,
        subjectId: subjectFilter,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setAttempt(data);
        setCurrentIndex(0);
        setAnswers({});
        setFlaggedIds(new Set());
        setEliminatedOptions({});
        setTotalSecondsElapsed(0);
        setQuestionSeconds(0);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to start quiz:", err);
        setLoading(false);
      });
  }, [quizType, subjectFilter]);

  // Timers
  useEffect(() => {
    if (!attempt || attempt.status === "submitted") return;

    const interval = setInterval(() => {
      setTotalSecondsElapsed((prev) => prev + 1);
      setQuestionSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [attempt]);

  const handleJump = (index: number) => {
    setCurrentIndex(index);
    setQuestionSeconds(0);
    setDrawerOpen(false);
  };

  function formatDuration(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  if (loading) {
    return (
      <div className="p-12 rounded-2xl border bg-card shadow-2xs flex flex-col items-center justify-center min-h-[45vh] text-center space-y-3">
        <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-foreground">Initializing Exam Studio</h2>
          <p className="text-xs text-muted-foreground">
            Assembling verified questions, shuffling option IDs, and calibrating CSC subtest weights...
          </p>
        </div>
      </div>
    );
  }

  if (!attempt || !attempt.questions?.length) {
    return (
      <div className="p-12 rounded-2xl border bg-card text-center max-w-lg mx-auto space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-bold text-foreground">No Questions Available in This Mode</h2>
          <p className="text-xs text-muted-foreground">
            {quizType === "mistake_review"
              ? "Your Mistake Vault is currently clean! Take a 10-item sprint or 50-item mock first."
              : "Unable to assemble questions for this filter. Return to the dashboard or select another mode."}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 pt-2">
          <Link
            href="/quiz?type=sprint"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
          >
            <span>Start 10-Item Sprint</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border text-xs font-semibold hover:bg-muted transition-colors"
          >
            <span>Return to Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  // --- SUBMITTED / ASSESSMENT REPORT VIEW ---
  if (attempt.status === "submitted" && attempt.score) {
    const score = attempt.score;
    const isPass = score.passed;

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Executive Assessment Report Header (Fitme Studio Scorecard Style) */}
        <div className="p-6 rounded-2xl border bg-card shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                isPass
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "bg-amber-500/10 text-amber-600"
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>
                {isPass
                  ? "CSC Benchmark Met (≥ 80.00%)"
                  : "Below 80.00% CSC Benchmark — Logged to Mistake Vault"}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Official Assessment Report
            </h1>
            <p className="text-sm text-muted-foreground">
              Completed {score.totalItems} items in {formatDuration(score.timeSpentSeconds)} •{" "}
              {score.correctItems} correct answers recorded.
            </p>
          </div>

          {/* Score Pill Box */}
          <div className="p-4 rounded-xl border bg-muted/40 text-center min-w-[150px] shrink-0">
            <div className="text-3xl font-extrabold tracking-tight text-foreground">
              {score.percentage.toFixed(1)}%
            </div>
            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mt-0.5">
              Overall Rating
            </div>
            <div
              className={`mt-2 text-[11px] font-bold px-2.5 py-0.5 rounded-md inline-block ${
                isPass
                  ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-700 border border-amber-500/20"
              }`}
            >
              {isPass ? "PASSED" : "NEEDS DRILL"}
            </div>
          </div>
        </div>

        {/* Subtest Score Breakdown Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {score.subtestScores.map((sub) => (
            <div key={sub.subjectId} className="p-4 rounded-xl border bg-card shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground truncate">
                  {sub.subjectName}
                </span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    sub.passed
                      ? "bg-emerald-500/10 text-emerald-600"
                      : "bg-amber-500/10 text-amber-600"
                  }`}
                >
                  {sub.passed ? "≥80%" : "<80%"}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold text-foreground">
                  {sub.percentage.toFixed(0)}%
                </span>
                <span className="text-xs text-muted-foreground">
                  {sub.correctItems} / {sub.totalItems} items
                </span>
              </div>
              <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    sub.passed ? "bg-emerald-500" : "bg-primary"
                  }`}
                  style={{ width: `${Math.min(100, sub.percentage)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Item-by-Item Key & Distractor Trap Analysis */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                Item Rationales & Distractor Analysis
              </h2>
              <p className="text-xs text-muted-foreground">
                Review explanations and common civil service exam traps for each question.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/vault"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-muted transition-colors"
              >
                <span>Open Mistake Vault</span>
              </Link>
              <button
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Assessment</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {attempt.questions.map((q, idx) => {
              const chosenId = attempt.answers[q.questionId];

              return (
                <div
                  key={q.questionId}
                  className="p-5 rounded-2xl border bg-card shadow-2xs space-y-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground">Question {idx + 1}</span>
                      <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-semibold text-[11px]">
                        {SUBJECT_LABELS[q.subjectId] || q.subjectId}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground font-medium">
                      {chosenId ? "Answered" : "Skipped"}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-foreground whitespace-pre-line leading-relaxed">
                    {q.text}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const isChosen = chosenId === opt.id;
                      const letter = String.fromCharCode(65 + oIdx);
                      return (
                        <div
                          key={opt.id}
                          className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                            isChosen
                              ? "bg-primary/10 border-primary/40 font-semibold text-primary"
                              : "bg-muted/30 border-border text-muted-foreground"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-md bg-background border flex items-center justify-center text-[10px] font-bold text-foreground shrink-0">
                              {letter}
                            </span>
                            <span>{opt.text}</span>
                          </div>
                          {isChosen && (
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-primary text-primary-foreground shrink-0">
                              Selected
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="p-3.5 rounded-xl bg-muted/50 border text-xs space-y-2">
                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                        <span>Official Rule & Solution</span>
                      </div>
                      <p className="text-muted-foreground leading-relaxed">{q.explanation}</p>
                      {q.trapExplanation && (
                        <div className="pt-2 border-t text-amber-800 flex items-start gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span>
                            <strong className="font-semibold">Distractor Trap:</strong>{" "}
                            {q.trapExplanation}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- ACTIVE EXAM STUDIO VIEW ---
  const currentQ: ShuffledQuestion = attempt.questions[currentIndex];
  const chosenOptionId = answers[currentQ.questionId] || null;
  const isFlagged = flaggedIds.has(currentQ.questionId);
  const currentEliminated = eliminatedOptions[currentQ.questionId] || new Set();

  // 67-Second Pacing Benchmark (190 mins / 170 items = 67s)
  const PACING_TARGET = 67;
  const isOverBudget = questionSeconds > 75;
  const isApproaching = questionSeconds >= 50 && questionSeconds <= 75;

  const handleSelectOption = (optionId: string) => {
    if (currentEliminated.has(optionId)) {
      const nextSet = new Set(currentEliminated);
      nextSet.delete(optionId);
      setEliminatedOptions((prev) => ({ ...prev, [currentQ.questionId]: nextSet }));
    }
    setAnswers((prev) => ({ ...prev, [currentQ.questionId]: optionId }));
  };

  const handleToggleEliminate = (e: React.MouseEvent, optionId: string) => {
    e.stopPropagation();
    const nextSet = new Set(currentEliminated);
    if (nextSet.has(optionId)) {
      nextSet.delete(optionId);
    } else {
      nextSet.add(optionId);
      if (chosenOptionId === optionId) {
        setAnswers((prev) => ({ ...prev, [currentQ.questionId]: null }));
      }
    }
    setEliminatedOptions((prev) => ({ ...prev, [currentQ.questionId]: nextSet }));
  };

  const handleToggleFlag = () => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(currentQ.questionId)) next.delete(currentQ.questionId);
      else next.add(currentQ.questionId);
      return next;
    });
  };

  const handleSubmitExam = async () => {
    setSubmitting(true);
    setShowSubmitModal(false);
    try {
      const res = await fetch(`/api/quiz/${attempt.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers,
          timeSpentSeconds: totalSecondsElapsed,
        }),
      });
      const updated = await res.json();
      setAttempt(updated);
    } catch (err) {
      console.error("Failed to submit exam:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = Object.values(answers).filter(Boolean).length;
  const totalCount = attempt.questions.length;
  const progressPct = Math.round(((currentIndex + 1) / totalCount) * 100);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Studio Mode Switcher Header (Fitme Studio Top Bar) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            Exam Studio
          </h1>
          <p className="text-xs text-muted-foreground">
            {subjectFilter
              ? `Targeted Subtest Drill: ${SUBJECT_LABELS[subjectFilter] || subjectFilter}`
              : quizType === "mini_mock"
              ? "50-Item Proportional Civil Service Mini-Mock Simulation"
              : quizType === "mistake_review"
              ? "Mistake Vault Recovery Session (2x Consecutive Hits to Graduate)"
              : "10-Item Multi-Subject Quickie Sprint"}
          </p>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-card border text-xs font-semibold self-start sm:self-auto">
          <Link
            href="/quiz?type=sprint"
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              quizType === "sprint" && !subjectFilter
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            10-Item Sprint
          </Link>
          <Link
            href="/quiz?type=mini_mock"
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              quizType === "mini_mock"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            50-Item Mock
          </Link>
          <Link
            href="/quiz?type=mistake_review"
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              quizType === "mistake_review"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Vault Drill
          </Link>
        </div>
      </div>

      {/* Top Precision Control Bar */}
      <div className="p-3.5 rounded-2xl border bg-card shadow-2xs flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-primary" />
            <span>
              Item {currentIndex + 1} of {totalCount}
            </span>
          </button>

          <span className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-semibold">
            {SUBJECT_LABELS[currentQ.subjectId] || currentQ.subjectId}
          </span>
        </div>

        {/* Right Controls: 67s Pacing Indicator, Total Timer & Flag */}
        <div className="flex items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${
              isOverBudget
                ? "bg-rose-500/10 text-rose-600 border-rose-500/30"
                : isApproaching
                ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                : "bg-muted/60 text-foreground border-border"
            }`}
            title="Target Pacing: 67 seconds per question"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>
              Item Pace: {questionSeconds}s / {PACING_TARGET}s
            </span>
          </div>

          <button
            onClick={handleToggleFlag}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              isFlagged
                ? "bg-amber-500/10 border-amber-500/40 text-amber-700"
                : "bg-background hover:bg-muted text-muted-foreground"
            }`}
          >
            <Flag className={`w-3.5 h-3.5 ${isFlagged ? "fill-amber-500 text-amber-600" : ""}`} />
            <span className="hidden sm:inline">{isFlagged ? "Flagged" : "Flag"}</span>
          </button>
        </div>
      </div>

      {/* Subtle Progress Hairline */}
      <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main Question Workspace Card */}
      <div className="p-6 sm:p-8 rounded-2xl border bg-card shadow-2xs space-y-6">
        {/* Over-budget subtle advisory */}
        {isOverBudget && (
          <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-900 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Pacing Advisory: You have spent over 75 seconds on this item. Consider flagging for review to protect your overall exam time budget.
              </span>
            </div>
          </div>
        )}

        {/* Question Prompt */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Question Prompt
          </div>
          <div className="text-base sm:text-lg font-medium text-foreground leading-relaxed whitespace-pre-line">
            {currentQ.text}
          </div>
        </div>

        {/* Options List with Distractor Elimination Tool */}
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground pb-1">
            <span className="font-medium">Select the single best answer:</span>
            <span className="text-[11px]">Click the eye icon to strike through distractors</span>
          </div>

          {currentQ.options.map((opt, optIdx) => {
            const isSelected = chosenOptionId === opt.id;
            const isEliminated = currentEliminated.has(opt.id);
            const letter = String.fromCharCode(65 + optIdx);

            return (
              <div
                key={opt.id}
                onClick={() => handleSelectOption(opt.id)}
                className={`group relative flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer select-none text-sm ${
                  isSelected
                    ? "bg-primary/[0.06] border-primary ring-1 ring-primary text-foreground font-semibold shadow-2xs"
                    : isEliminated
                    ? "bg-muted/40 border-border text-muted-foreground line-through opacity-55"
                    : "bg-background hover:bg-muted/40 border-border hover:border-primary/40 text-foreground"
                }`}
              >
                <div className="flex items-center gap-3.5 pr-8">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border transition-colors ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : isEliminated
                        ? "bg-muted text-muted-foreground border-border"
                        : "bg-card text-foreground border-border group-hover:border-primary/40"
                    }`}
                  >
                    {letter}
                  </div>
                  <span className="leading-snug">{opt.text}</span>
                </div>

                {/* Distractor Strike-Through Button (Fitme Eye/EyeOff Pattern) */}
                <button
                  type="button"
                  onClick={(e) => handleToggleEliminate(e, opt.id)}
                  title={
                    isEliminated ? "Restore option" : "Strike through eliminated distractor"
                  }
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
                >
                  {isEliminated ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4 opacity-60 group-hover:opacity-100" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Card Footer Controls */}
        <div className="pt-4 border-t flex items-center justify-between gap-3">
          <button
            onClick={() => handleJump(Math.max(0, currentIndex - 1))}
            disabled={currentIndex === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border bg-background hover:bg-muted disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-foreground transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="text-xs text-muted-foreground font-medium hidden sm:block">
            {answeredCount} of {totalCount} answered
          </div>

          <div className="flex items-center gap-2">
            {currentIndex < totalCount - 1 ? (
              <button
                onClick={() => handleJump(currentIndex + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition-colors shadow-xs cursor-pointer"
              >
                <span>Next Item</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setShowSubmitModal(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition-colors shadow-xs cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Finish & Grade</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Question Matrix Modal Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="bg-card border rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b">
              <div>
                <h3 className="font-bold text-base text-foreground">Question Navigator</h3>
                <p className="text-xs text-muted-foreground">
                  Jump directly to any item or inspect flagged questions.
                </p>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" /> Answered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm border bg-muted inline-block" /> Unanswered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" /> Flagged
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 max-h-[50vh] overflow-y-auto py-1">
              {attempt.questions.map((q, idx) => {
                const isAns = !!answers[q.questionId];
                const isFlg = flaggedIds.has(q.questionId);
                const isCurr = idx === currentIndex;

                return (
                  <button
                    key={q.questionId}
                    onClick={() => handleJump(idx)}
                    className={`h-10 rounded-lg font-bold text-xs flex items-center justify-center border transition-all cursor-pointer ${
                      isCurr ? "ring-2 ring-primary ring-offset-1" : ""
                    } ${
                      isFlg
                        ? "bg-amber-500/15 text-amber-800 border-amber-500/40"
                        : isAns
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted/50 text-foreground hover:bg-muted border-border"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t flex items-center justify-between">
              <span className="text-xs text-muted-foreground font-medium">
                {answeredCount} of {totalCount} items answered
              </span>
              <button
                onClick={() => {
                  setDrawerOpen(false);
                  setShowSubmitModal(true);
                }}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
              >
                Submit Assessment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-foreground">Submit Assessment for Grading?</h3>
              <p className="text-xs text-muted-foreground">
                Your responses will be evaluated against the 80.00% Civil Service Commission standard.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-muted/50 border space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Assessment Items</span>
                <span className="font-bold text-foreground">{totalCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Completed Responses</span>
                <span className="font-bold text-emerald-600">{answeredCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Unanswered Items</span>
                <span className="font-bold text-rose-600">{totalCount - answeredCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Flagged for Review</span>
                <span className="font-bold text-amber-600">{flaggedIds.size}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                onClick={() => setShowSubmitModal(false)}
                className="flex-1 py-2.5 px-4 rounded-lg border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                Return to Exam
              </button>
              <button
                onClick={handleSubmitExam}
                disabled={submitting}
                className="flex-1 py-2.5 px-4 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Grading..." : "Confirm & Grade"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-xs text-muted-foreground">
          Loading Exam Studio...
        </div>
      }
    >
      <QuizRunner />
    </Suspense>
  );
}
