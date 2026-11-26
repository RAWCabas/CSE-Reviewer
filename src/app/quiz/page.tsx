"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sparkles,
  Scale,
  EyeOff,
  Eye,
  Zap,
  ShieldAlert,
  ArrowRight,
  Terminal,
} from "lucide-react";
import { QuizAttempt, ShuffledQuestion } from "@/lib/schemas/quiz";

const SUBJECT_LABELS: Record<string, string> = {
  verbal: "Verbal Ability",
  analytical: "Analytical Ability",
  numerical: "Numerical Ability",
  gen_info: "General Information (Laws)",
  clerical: "Clerical Operations",
};

function QuizTerminal() {
  const searchParams = useSearchParams();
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

  // Timers
  const [totalSecondsElapsed, setTotalSecondsElapsed] = useState(0);
  const [questionSeconds, setQuestionSeconds] = useState(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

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
  };

  function formatDuration(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#dedad0] bg-white p-12 flex flex-col items-center justify-center min-h-[50vh] text-center space-y-3">
        <div className="w-10 h-10 border-3 border-[#0d5c46] border-t-transparent rounded-full animate-spin" />
        <div className="space-y-1">
          <h2 className="text-base font-extrabold text-[#141e1b]">
            Generating Randomized Examination Packet
          </h2>
          <p className="text-xs text-[#5c6863]">
            Shuffling immutable option IDs and locking attempt snapshot...
          </p>
        </div>
      </div>
    );
  }

  if (!attempt || !attempt.questions?.length) {
    return (
      <div className="rounded-3xl border border-[#dedad0] bg-white p-10 text-center max-w-lg mx-auto space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#0d5c46]/10 text-[#0d5c46] mx-auto flex items-center justify-center">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-extrabold text-[#141e1b]">
          No Questions in Selected Queue
        </h2>
        <p className="text-xs text-[#5c6863]">
          {quizType === "mistake_review"
            ? "Your Mistake Vault has zero pending errors! Launch a 10-item Quickie Sprint or 50-item Mock first."
            : "No items matched this filter."}
        </p>
        <div className="flex justify-center gap-2 pt-2">
          <Link
            href="/quiz?type=sprint"
            className="px-4 py-2.5 rounded-xl bg-[#0d5c46] text-white text-xs font-bold"
          >
            Start 10-Item Sprint
          </Link>
          <Link
            href="/"
            className="px-4 py-2.5 rounded-xl border border-[#dedad0] text-xs font-bold"
          >
            Command Center
          </Link>
        </div>
      </div>
    );
  }

  // --- SUBMITTED / OFFICIAL DIAGNOSTIC REPORT ---
  if (attempt.status === "submitted" && attempt.score) {
    const score = attempt.score;
    const isPass = score.passed;

    return (
      <div className="space-y-6">
        {/* Dark Forest Executive Result Banner */}
        <div className="rounded-3xl bg-[#0b1d18] text-white p-6 sm:p-8 border border-[#1a3b31] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#15342b] border border-emerald-500/30 text-amber-300 text-[11px] font-bold uppercase tracking-wider">
              <Scale className="w-3.5 h-3.5" />
              <span>
                {isPass
                  ? "CSC 80.00% Benchmark Achieved"
                  : "Below 80.00% Benchmark • Missed Items Sent to Vault"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Official Diagnostic Transcript
            </h1>
            <p className="text-xs sm:text-sm text-[#9cbab0]">
              Graded {score.totalItems} items in {formatDuration(score.timeSpentSeconds)} •{" "}
              {score.correctItems} verified correct responses.
            </p>
          </div>

          <div className="rounded-2xl bg-[#112a23] border border-[#20483c] p-5 text-center min-w-[160px]">
            <div className="text-4xl font-black text-white">
              {score.percentage.toFixed(1)}%
            </div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 mt-1">
              Required: 80.0%
            </div>
            <span
              className={`mt-2.5 inline-block px-3 py-0.5 rounded-md text-[11px] font-extrabold ${
                isPass
                  ? "bg-emerald-500 text-[#071511]"
                  : "bg-amber-400 text-[#0b1d18]"
              }`}
            >
              {isPass ? "ELIGIBLE PACE" : "NEEDS DRILL"}
            </span>
          </div>
        </div>

        {/* Subtest Breakdown Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {score.subtestScores.map((sub) => (
            <div
              key={sub.subjectId}
              className="rounded-2xl bg-white p-4 border border-[#dedad0] space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#141e1b] truncate">
                  {sub.subjectName}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    sub.passed
                      ? "bg-emerald-500/15 text-emerald-900"
                      : "bg-amber-500/20 text-amber-900"
                  }`}
                >
                  {sub.passed ? "≥80%" : "<80%"}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-black text-[#141e1b]">
                  {sub.percentage.toFixed(0)}%
                </span>
                <span className="text-xs text-[#5c6863] font-semibold">
                  {sub.correctItems}/{sub.totalItems} correct
                </span>
              </div>
              <div className="w-full h-2 bg-[#ebe9e1] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    sub.passed ? "bg-[#0d5c46]" : "bg-amber-500"
                  }`}
                  style={{ width: `${Math.min(100, sub.percentage)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Answer Key & Legal / Quantitative Rationales */}
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-lg font-extrabold text-[#141e1b]">
              Item-by-Item Rationales & Distractor Traps
            </h2>
            <div className="flex items-center gap-2">
              <Link
                href="/vault"
                className="px-3.5 py-2 rounded-xl border border-[#d5d1c5] bg-white text-xs font-bold hover:bg-[#ebe9e1]"
              >
                Open Mistake Vault
              </Link>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-[#0d5c46] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Randomized Set</span>
              </button>
            </div>
          </div>

          <div className="space-y-3.5">
            {attempt.questions.map((q, idx) => {
              const chosenId = attempt.answers[q.questionId];

              return (
                <div
                  key={q.questionId}
                  className="rounded-2xl bg-white p-6 border border-[#dedad0] space-y-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-[#0b1d18] text-white font-bold">
                        Item #{idx + 1}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-[#f4f3ee] text-[#141e1b] border border-[#e2dfd5] font-bold">
                        {SUBJECT_LABELS[q.subjectId] || q.subjectId}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#5c6863]">
                      {chosenId ? "Response Recorded" : "Unanswered"}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-semibold text-[#141e1b] leading-relaxed whitespace-pre-line">
                    {q.text}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, oIdx) => {
                      const isChosen = chosenId === opt.id;
                      const letter = String.fromCharCode(65 + oIdx);
                      return (
                        <div
                          key={opt.id}
                          className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                            isChosen
                              ? "bg-[#0d5c46]/10 border-[#0d5c46] font-bold text-[#0b1d18]"
                              : "bg-[#f8f7f3] border-[#e5e2d9] text-[#5c6863]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="w-6 h-6 rounded-lg bg-white border border-[#dedad0] flex items-center justify-center font-extrabold text-[#141e1b] shrink-0">
                              {letter}
                            </span>
                            <span>{opt.text}</span>
                          </div>
                          {isChosen && (
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#0d5c46] text-white shrink-0">
                              Your Pick
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="rounded-xl bg-[#f4f3ee] border border-[#e2dfd5] p-4 text-xs space-y-2">
                      <div className="font-extrabold text-[#0d5c46] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Official Rule & Solution Breakdown</span>
                      </div>
                      <p className="text-[#1c2824] leading-relaxed">{q.explanation}</p>
                      {q.trapExplanation && (
                        <div className="pt-2 border-t border-[#dfdcd2] text-amber-900 font-medium flex items-start gap-1.5">
                          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                          <span>
                            <strong>Common Examinee Trap:</strong> {q.trapExplanation}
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

  // --- SPLIT-PANE DIGITAL EXAM TERMINAL VIEW ---
  const currentQ: ShuffledQuestion = attempt.questions[currentIndex];
  const chosenOptionId = answers[currentQ.questionId] || null;
  const isFlagged = flaggedIds.has(currentQ.questionId);
  const currentEliminated = eliminatedOptions[currentQ.questionId] || new Set();

  // 67-second circular SVG ring calculation
  const PACING_TARGET = 67;
  const ringRadius = 15;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCirc - (Math.min(PACING_TARGET, questionSeconds) / PACING_TARGET) * ringCirc;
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

  return (
    <div className="space-y-6">
      {/* Top Terminal Mode Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#dfdcd2] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0b1d18] text-emerald-400 flex items-center justify-center">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#141e1b]">
              Digital Examination Terminal
            </h1>
            <p className="text-xs text-[#5c6863]">
              {subjectFilter
                ? `Focused Subtest Drill • ${SUBJECT_LABELS[subjectFilter] || subjectFilter}`
                : quizType === "mini_mock"
                ? "50-Item Proportional Civil Service Mock Simulation"
                : quizType === "mistake_review"
                ? "Mistake Vault Recovery Drill"
                : "10-Item Quickie Commute Sprint"}
            </p>
          </div>
        </div>

        {/* Mode Switcher Pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#e8e6de] border border-[#d8d5c9] text-xs font-bold self-start sm:self-auto">
          <Link
            href="/quiz?type=sprint"
            className={`px-3 py-1.5 rounded-lg transition-all ${
              quizType === "sprint" && !subjectFilter
                ? "bg-[#0b1d18] text-white shadow-2xs"
                : "text-[#5c6863] hover:text-[#141e1b]"
            }`}
          >
            10-Item Quickie
          </Link>
          <Link
            href="/quiz?type=mini_mock"
            className={`px-3 py-1.5 rounded-lg transition-all ${
              quizType === "mini_mock"
                ? "bg-[#0b1d18] text-white shadow-2xs"
                : "text-[#5c6863] hover:text-[#141e1b]"
            }`}
          >
            50-Item Mini-Mock
          </Link>
          <Link
            href="/quiz?type=mistake_review"
            className={`px-3 py-1.5 rounded-lg transition-all ${
              quizType === "mistake_review"
                ? "bg-[#0b1d18] text-white shadow-2xs"
                : "text-[#5c6863] hover:text-[#141e1b]"
            }`}
          >
            Vault Recovery
          </Link>
        </div>
      </div>

      {/* 2-COLUMN SPLIT TERMINAL: 8 Cols Question Sheet + 4 Cols Always-Visible Navigator Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT 8 COLS: Question Paper Sheet */}
        <div className="lg:col-span-8 rounded-3xl bg-white border border-[#dedad0] shadow-xs overflow-hidden">
          {/* Question Sheet Top Telemetry Ribbon */}
          <div className="px-6 py-4 bg-[#faf9f5] border-b border-[#ece9e0] flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 rounded-lg bg-[#0b1d18] text-white text-xs font-extrabold">
                Question {currentIndex + 1} of {totalCount}
              </span>
              <span className="px-3 py-1 rounded-lg bg-[#0d5c46]/10 text-[#0d5c46] text-xs font-bold">
                {SUBJECT_LABELS[currentQ.subjectId] || currentQ.subjectId}
              </span>
            </div>

            {/* 67-Second Circular SVG Pacing Ring + Flag Button */}
            <div className="flex items-center gap-3">
              <div
                className={`flex items-center gap-2 px-3 py-1 rounded-xl border text-xs font-bold ${
                  isOverBudget
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-800"
                    : isApproaching
                    ? "bg-amber-500/15 border-amber-500/30 text-amber-900"
                    : "bg-white border-[#dedad0] text-[#141e1b]"
                }`}
                title="Official CSC Pacing Budget: 67 seconds per item"
              >
                <svg className="w-6 h-6 -rotate-90" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r={ringRadius}
                    stroke="#e5e2d9"
                    strokeWidth="3.5"
                    fill="transparent"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r={ringRadius}
                    stroke={
                      isOverBudget ? "#be123c" : isApproaching ? "#d97706" : "#0d5c46"
                    }
                    strokeWidth="3.5"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-300"
                  />
                </svg>
                <span>
                  {questionSeconds}s <span className="text-[#5c6863] font-normal">/ 67s</span>
                </span>
              </div>

              <button
                onClick={handleToggleFlag}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isFlagged
                    ? "bg-amber-500/20 border-amber-600/40 text-amber-900"
                    : "bg-white border-[#dedad0] text-[#5c6863] hover:text-[#141e1b]"
                }`}
              >
                <Flag className={`w-3.5 h-3.5 ${isFlagged ? "fill-amber-600 text-amber-700" : ""}`} />
                <span>{isFlagged ? "Flagged" : "Flag"}</span>
              </button>
            </div>
          </div>

          {/* Question Body & Choices */}
          <div className="p-6 sm:p-8 space-y-6">
            {isOverBudget && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-950 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  You have exceeded the 67-second CSC item pace. Lock in your best estimate or flag this item to revisit.
                </span>
              </div>
            )}

            <div className="text-base sm:text-lg font-bold text-[#141e1b] leading-relaxed whitespace-pre-line">
              {currentQ.text}
            </div>

            {/* 4 Options with Strike-Through Elimination */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#5c6863]">
                <span>Select One Response</span>
                <span>Click eye icon to cross out distractors</span>
              </div>

              {currentQ.options.map((opt, optIdx) => {
                const isSelected = chosenOptionId === opt.id;
                const isEliminated = currentEliminated.has(opt.id);
                const letter = String.fromCharCode(65 + optIdx);

                return (
                  <div
                    key={opt.id}
                    onClick={() => handleSelectOption(opt.id)}
                    className={`group relative flex items-center justify-between p-4 rounded-2xl border-2 transition-all cursor-pointer select-none text-sm ${
                      isSelected
                        ? "bg-[#0d5c46]/[0.08] border-[#0d5c46] text-[#141e1b] font-bold shadow-2xs"
                        : isEliminated
                        ? "bg-[#f8f7f4] border-[#eae7df] text-[#9b988e] line-through opacity-60"
                        : "bg-white hover:bg-[#faf9f5] border-[#e5e2d9] hover:border-[#0d5c46]/50 text-[#141e1b] font-medium"
                    }`}
                  >
                    <div className="flex items-center gap-3.5 pr-8">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 transition-colors ${
                          isSelected
                            ? "bg-[#0d5c46] text-white"
                            : isEliminated
                            ? "bg-[#eae7df] text-[#8c897f]"
                            : "bg-[#f4f3ee] text-[#141e1b] border border-[#dedad0] group-hover:border-[#0d5c46]"
                        }`}
                      >
                        {letter}
                      </div>
                      <span className="leading-snug">{opt.text}</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleToggleEliminate(e, opt.id)}
                      title={isEliminated ? "Restore choice" : "Eliminate distractor"}
                      className="p-1.5 rounded-lg text-[#7d8782] hover:text-[#141e1b] hover:bg-[#ebe9e1] transition-colors cursor-pointer shrink-0"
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

            {/* Bottom Sheet Controls */}
            <div className="pt-5 border-t border-[#ece9e0] flex items-center justify-between gap-3">
              <button
                onClick={() => handleJump(Math.max(0, currentIndex - 1))}
                disabled={currentIndex === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-white hover:bg-[#f4f3ee] disabled:opacity-40 disabled:pointer-events-none text-xs font-bold text-[#141e1b] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              {currentIndex < totalCount - 1 ? (
                <button
                  onClick={() => handleJump(currentIndex + 1)}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white text-xs font-bold transition-colors shadow-xs cursor-pointer"
                >
                  <span>Next Question</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={() => setShowSubmitModal(true)}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b1d18] text-xs font-extrabold transition-colors shadow-xs cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Submit & Grade</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT 4 COLS: Always-Visible Live Navigator & Telemetry Rail */}
        <div className="lg:col-span-4 lg:sticky lg:top-6 space-y-4">
          {/* Dark Obsidian Session Clock Card */}
          <div className="rounded-3xl bg-[#0b1d18] text-white p-5 border border-[#1a3b31] flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                Session Elapsed
              </div>
              <div className="text-2xl font-black tracking-tight mt-0.5 font-mono">
                {formatDuration(totalSecondsElapsed)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#8ab0a3]">
                Completion
              </div>
              <div className="text-lg font-extrabold text-amber-400 mt-0.5">
                {answeredCount} / {totalCount}
              </div>
            </div>
          </div>

          {/* Live Question Matrix Card */}
          <div className="rounded-3xl bg-white p-5 border border-[#dedad0] shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#141e1b]">
                Question Matrix
              </h3>
              <span className="text-[11px] font-semibold text-[#5c6863]">
                1-Click Jump
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 max-h-[260px] overflow-y-auto p-0.5">
              {attempt.questions.map((q, idx) => {
                const isAns = !!answers[q.questionId];
                const isFlg = flaggedIds.has(q.questionId);
                const isCurr = idx === currentIndex;

                return (
                  <button
                    key={q.questionId}
                    onClick={() => handleJump(idx)}
                    className={`h-10 rounded-xl font-extrabold text-xs flex items-center justify-center border transition-all cursor-pointer ${
                      isCurr ? "ring-2 ring-[#0b1d18] ring-offset-1" : ""
                    } ${
                      isFlg
                        ? "bg-amber-500/20 text-amber-950 border-amber-600/40"
                        : isAns
                        ? "bg-[#0d5c46] text-white border-[#0d5c46]"
                        : "bg-[#f4f3ee] text-[#141e1b] hover:bg-[#e5e3db] border-[#dedad0]"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#5c6863] font-medium pt-2 border-t border-[#f0eee8]">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0d5c46] inline-block" /> Answered
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#f4f3ee] border border-[#dedad0] inline-block" />{" "}
                Pending
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" /> Flagged
              </span>
            </div>

            <button
              onClick={() => setShowSubmitModal(true)}
              className="w-full py-3 px-4 rounded-xl bg-[#0b1d18] hover:bg-[#14332a] text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
            >
              Finish & Grade Examination
            </button>
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#dedad0] rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-[#141e1b]">
                Finalize & Grade Examination?
              </h3>
              <p className="text-xs text-[#5c6863]">
                Your test sheet will be evaluated against the 80.00% Civil Service Commission passing mark.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#f4f3ee] border border-[#e2dfd5] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#5c6863]">Total Test Items</span>
                <span className="font-extrabold text-[#141e1b]">{totalCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5c6863]">Answered Items</span>
                <span className="font-extrabold text-[#0d5c46]">{answeredCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5c6863]">Unanswered Items</span>
                <span className="font-extrabold text-rose-700">{totalCount - answeredCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5c6863]">Flagged for Review</span>
                <span className="font-extrabold text-amber-800">{flaggedIds.size}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                onClick={() => setShowSubmitModal(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-[#d5d1c5] text-xs font-bold text-[#141e1b] hover:bg-[#f4f3ee] cursor-pointer"
              >
                Resume Exam
              </button>
              <button
                onClick={handleSubmitExam}
                disabled={submitting}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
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
        <div className="p-12 text-center text-xs text-[#5c6863]">
          Loading Examination Terminal...
        </div>
      }
    >
      <QuizTerminal />
    </Suspense>
  );
}
