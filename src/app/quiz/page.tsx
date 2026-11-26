"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RotateCcw,
  LayoutGrid,
  Check,
  X,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { QuizAttempt, ShuffledQuestion } from "@/lib/schemas/quiz";

function QuizRunner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const quizType = searchParams.get("type") || "sprint";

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

  // Initialize or fetch attempt
  useEffect(() => {
    fetch("/api/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quizType, level: "professional" }),
    })
      .then((res) => res.json())
      .then((data) => {
        setAttempt(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to start quiz:", err);
        setLoading(false);
      });
  }, [quizType]);

  // Timers: Overall & 67-Second Question Pacing Ring
  useEffect(() => {
    if (!attempt || attempt.status === "submitted") return;

    const interval = setInterval(() => {
      setTotalSecondsElapsed((prev) => prev + 1);
      setQuestionSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [attempt]);

  // Reset per-question pacing timer when moving between questions
  const handleJump = (index: number) => {
    setCurrentIndex(index);
    setQuestionSeconds(0);
    setDrawerOpen(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-lg font-bold text-slate-800">Preparing Test Paper...</h2>
        <p className="text-xs text-slate-500 mt-1">
          Randomizing option IDs and balancing civil service subject quotas.
        </p>
      </div>
    );
  }

  if (!attempt || !attempt.questions.length) {
    return (
      <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center max-w-md mx-auto">
        <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900">No Questions Available</h2>
        <p className="text-xs text-slate-500 mt-2">
          Unable to generate test attempt for this mode. Please ensure questions are loaded in the database.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block bg-blue-600 text-white font-semibold text-xs px-4 py-2 rounded-lg"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  // --- RESULTS VIEW (SUBMITTED) ---
  if (attempt.status === "submitted" && attempt.score) {
    const score = attempt.score;
    const isPass = score.passed;

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Pass/Fail Banner */}
        <div
          className={`p-6 rounded-2xl border text-center relative overflow-hidden shadow-sm ${
            isPass
              ? "bg-gradient-to-br from-emerald-600 to-teal-800 text-white border-emerald-500"
              : "bg-gradient-to-br from-slate-900 to-blue-950 text-white border-slate-800"
          }`}
        >
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full mb-3">
            {isPass ? "🎉 Examination Result: PASSED" : "🎯 Examination Result: REVIEW NEEDED"}
          </div>
          <div className="text-5xl font-black tracking-tight">{score.percentage.toFixed(1)}%</div>
          <p className="text-sm font-medium mt-1 text-white/90">
            {score.correctItems} of {score.totalItems} items answered correctly
          </p>
          <div className="mt-3 text-xs bg-black/20 inline-block px-3 py-1 rounded-full">
            CSC Official Passing Benchmark: <span className="font-bold">80.00%</span>
          </div>
        </div>

        {/* Subtest Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
            Subtest Score Breakdown
          </h3>
          <div className="space-y-2.5">
            {score.subtestScores.map((sub) => (
              <div key={sub.subjectId} className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">{sub.subjectName}</span>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">
                    {sub.correctItems}/{sub.totalItems}
                  </span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded ${
                      sub.passed
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {sub.percentage.toFixed(0)}% {sub.passed ? "✓" : "✗"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Question-by-Question Review with Explanations & Trap Analysis */}
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-blue-600" /> Detailed Answer Explanations
          </h3>

          {attempt.questions.map((q, idx) => {
            const chosenId = attempt.answers[q.questionId];
            // Since attempt is graded, options are present
            const isCorrect = chosenId && q.options.some((opt) => opt.id === chosenId);

            return (
              <div
                key={q.questionId}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Item #{idx + 1}</span>
                  <span className="uppercase text-[10px] tracking-wider bg-slate-100 px-2 py-0.5 rounded">
                    {q.subjectId}
                  </span>
                </div>

                <div className="text-sm font-medium text-slate-900 whitespace-pre-line leading-relaxed">
                  {q.text}
                </div>

                {/* Options List */}
                <div className="space-y-1.5 pt-1">
                  {q.options.map((opt) => {
                    const isChosen = chosenId === opt.id;
                    return (
                      <div
                        key={opt.id}
                        className={`text-xs p-2.5 rounded-lg border flex items-center justify-between ${
                          isChosen
                            ? "bg-blue-50 border-blue-400 font-semibold text-blue-900"
                            : "bg-slate-50 border-slate-200 text-slate-600"
                        }`}
                      >
                        <span>{opt.text}</span>
                        {isChosen && <span className="text-[10px] uppercase font-bold">Your Choice</span>}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation Card */}
                {q.explanation && (
                  <div className="bg-blue-50/70 border border-blue-200/60 p-3.5 rounded-xl text-xs space-y-1.5 mt-2">
                    <div className="font-bold text-blue-950 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Key Explanation:
                    </div>
                    <p className="text-blue-900 leading-relaxed">{q.explanation}</p>
                    {q.trapExplanation && (
                      <p className="text-amber-800 bg-amber-50 p-2 rounded-md border border-amber-200/60 mt-1 font-medium">
                        ⚠️ <span className="font-bold">Trap Analysis:</span> {q.trapExplanation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-4">
          <button
            onClick={() => router.push("/quiz?type=sprint")}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm"
          >
            <RotateCcw className="w-4 h-4" /> Take Another Quiz
          </button>
          <Link
            href="/"
            className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-3 rounded-xl text-sm text-center"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // --- ACTIVE EXAM RUNNER VIEW ---
  const currentQ: ShuffledQuestion = attempt.questions[currentIndex];
  const chosenOptionId = answers[currentQ.questionId] || null;
  const isFlagged = flaggedIds.has(currentQ.questionId);
  const currentEliminated = eliminatedOptions[currentQ.questionId] || new Set();

  // 67-Second Circular Pacing Ring Calculation
  const PACING_TARGET = 67; // 190 mins / 170 items ≈ 67 seconds per item
  const pacingPercentage = Math.min(100, (questionSeconds / PACING_TARGET) * 100);
  const isOverBudget = questionSeconds > 75;
  const isApproaching = questionSeconds >= 50 && questionSeconds <= 75;

  const handleSelectOption = (optionId: string) => {
    // If eliminated, un-eliminate first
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
      // If currently chosen, deselect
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
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Top Runner Bar: Question Matrix Trigger, 67s Pacing Ring, Flag */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-3">
        {/* Question Counter & Matrix Drawer Trigger */}
        <button
          onClick={() => setDrawerOpen(true)}
          className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-800 transition-colors"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
          <span>
            Question {currentIndex + 1} / {totalCount} ▾
          </span>
        </button>

        {/* 67-Second Circular Pacing Ring Indicator (The Masterplan UX Feature) */}
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border transition-all ${
              isOverBudget
                ? "bg-rose-50 text-rose-700 border-rose-300 animate-pulse-red"
                : isApproaching
                ? "bg-amber-50 text-amber-700 border-amber-300"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
            title="CSC Target Pace: 67 seconds per item"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{questionSeconds}s</span>
          </div>

          {/* Flag Toggle Button */}
          <button
            onClick={handleToggleFlag}
            className={`p-1.5 rounded-lg border transition-colors ${
              isFlagged
                ? "bg-amber-100 border-amber-300 text-amber-700"
                : "bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600"
            }`}
            title="Flag question for review"
          >
            <Flag className={`w-4 h-4 ${isFlagged ? "fill-amber-500" : ""}`} />
          </button>
        </div>
      </div>

      {/* Over-budget pacing warning toast */}
      {isOverBudget && (
        <div className="bg-rose-50 border border-rose-200 p-2.5 rounded-xl text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>
            You are past 75s on this item. Consider picking your best guess, flagging it, and moving forward.
          </span>
        </div>
      )}

      {/* Main Question Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        {/* Subject Header */}
        <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
          <span className="uppercase tracking-wider">Item #{currentIndex + 1}</span>
          <span className="uppercase tracking-wider bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-bold">
            {currentQ.subjectId}
          </span>
        </div>

        {/* Question Text */}
        <div className="text-base font-semibold text-slate-900 leading-relaxed whitespace-pre-line">
          {currentQ.text}
        </div>

        {/* 4 Options with Strike-Through Tool */}
        <div className="space-y-2.5 pt-2">
          {currentQ.options.map((opt, optIdx) => {
            const isSelected = chosenOptionId === opt.id;
            const isEliminated = currentEliminated.has(opt.id);
            const letter = String.fromCharCode(65 + optIdx); // A, B, C, D

            return (
              <div
                key={opt.id}
                onClick={() => handleSelectOption(opt.id)}
                className={`group relative flex items-center justify-between p-3.5 rounded-xl border-2 transition-all cursor-pointer select-none text-sm font-medium ${
                  isSelected
                    ? "bg-blue-50/80 border-blue-600 text-blue-950 shadow-xs"
                    : isEliminated
                    ? "bg-slate-50 border-slate-200 text-slate-300 line-through opacity-60"
                    : "bg-white border-slate-200 hover:border-slate-300 text-slate-800"
                }`}
              >
                <div className="flex items-center gap-3 pr-8">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                      isSelected
                        ? "bg-blue-600 text-white"
                        : isEliminated
                        ? "bg-slate-200 text-slate-400"
                        : "bg-slate-100 text-slate-600 group-hover:bg-slate-200"
                    }`}
                  >
                    {letter}
                  </div>
                  <span className="leading-snug">{opt.text}</span>
                </div>

                {/* Option Strike-Through Elimination Button (Masterplan UX Feature) */}
                <button
                  onClick={(e) => handleToggleEliminate(e, opt.id)}
                  title="Cross out eliminated choice"
                  className={`p-1.5 rounded-md hover:bg-slate-200/80 text-slate-400 hover:text-slate-600 transition-colors ${
                    isEliminated ? "text-rose-500 hover:text-rose-700 font-bold" : ""
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Navigation Dock */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          onClick={() => handleJump(Math.max(0, currentIndex - 1))}
          disabled={currentIndex === 0}
          className="flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none px-4 py-2.5 rounded-xl text-xs font-bold transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Previous
        </button>

        {currentIndex < totalCount - 1 ? (
          <button
            onClick={() => handleJump(currentIndex + 1)}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-colors shadow-xs"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => setShowSubmitModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl text-xs font-bold transition-colors shadow-xs"
          >
            Submit Exam
          </button>
        )}
      </div>

      {/* 50-Item Question Matrix Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Question Matrix Jump</h3>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4 py-3 text-[11px] text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Answered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-200" /> Unanswered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Flagged
              </span>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 overflow-y-auto py-2">
              {attempt.questions.map((q, idx) => {
                const isAns = !!answers[q.questionId];
                const isFlg = flaggedIds.has(q.questionId);
                const isCurr = idx === currentIndex;

                return (
                  <button
                    key={q.questionId}
                    onClick={() => handleJump(idx)}
                    className={`h-10 rounded-xl font-bold text-xs flex items-center justify-center transition-all ${
                      isCurr
                        ? "ring-2 ring-blue-600 ring-offset-2"
                        : ""
                    } ${
                      isFlg
                        ? "bg-amber-100 text-amber-900 border border-amber-300"
                        : isAns
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 mt-2 flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-600">
                {answeredCount} of {totalCount} completed
              </span>
              <button
                onClick={() => {
                  setDrawerOpen(false);
                  setShowSubmitModal(true);
                }}
                className="bg-emerald-600 text-white font-bold px-4 py-1.5 rounded-lg"
              >
                Submit Paper
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Confirm Exam Submission?</h3>
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Total Items:</span>
                <span className="font-bold">{totalCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Answered:</span>
                <span className="font-bold text-emerald-600">{answeredCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Unanswered:</span>
                <span className="font-bold text-rose-600">{totalCount - answeredCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Flagged for Review:</span>
                <span className="font-bold text-amber-600">{flaggedIds.size}</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              Once submitted, your paper will be graded immediately against the CSC 80% passing standard.
            </p>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setShowSubmitModal(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs"
              >
                Continue Exam
              </button>
              <button
                onClick={handleSubmitExam}
                disabled={submitting}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs disabled:opacity-50"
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
        <div className="text-center py-12 text-sm text-slate-500">Loading quiz parameters...</div>
      }
    >
      <QuizRunner />
    </Suspense>
  );
}
