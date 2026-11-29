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
  ArrowLeft,
  ArrowRight,
  Zap,
  Layers,
  ShieldAlert,
} from "lucide-react";
import { Category, ExamMode, Track } from "@/lib/schemas/schema";
import {
  computeRemainingSeconds,
  getPlainProgressLabel,
} from "@/lib/plain-words";
import type {
  HydratedCseAttempt,
  HydratedExamQuestion,
} from "@/services/quiz-engine";

const CATEGORY_LABELS: Record<Category, string> = {
  verbal: "Verbal Ability",
  analytical: "Analytical Ability",
  numerical: "Numerical Ability",
  general_info: "General Information",
  clerical: "Clerical Operations",
};

function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

function ExamTerminalContent() {
  const searchParams = useSearchParams();
  const initialSubjectParam =
    searchParams.get("category") || searchParams.get("subject");

  // Step state: "choose" (Step A) -> "confirm" (Step B) -> "active" (or "results")
  const [step, setStep] = useState<"choose" | "confirm" | "exam">("choose");
  const [pickedMode, setPickedMode] = useState<ExamMode | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialSubjectParam &&
      ["verbal", "analytical", "numerical", "general_info", "clerical"].includes(
        initialSubjectParam
      )
      ? initialSubjectParam
      : "all"
  );
  const [track, setTrack] = useState<Track>("professional");

  // Server chooser state
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [vaultCount, setVaultCount] = useState(0);
  const [secondsPerItem, setSecondsPerItem] = useState(60);

  // Active or finished attempt
  const [attempt, setAttempt] = useState<HydratedCseAttempt | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [timeUpBanner, setTimeUpBanner] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [reportedIds, setReportedIds] = useState<Set<string>>(new Set());

  // Load chooser state (and resume any in-progress attempt without creating a new attempt!)
  async function loadChooserState() {
    setLoading(true);
    setError(null);
    try {
      const savedTrack = localStorage.getItem("cse_preferred_level");
      if (savedTrack === "professional" || savedTrack === "subprofessional") {
        setTrack(savedTrack);
      }
    } catch {}

    try {
      const res = await fetch("/api/quiz");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load the Exam Terminal.");
        setLoading(false);
        return;
      }

      setVaultCount(data.vaultCount ?? 0);
      setSecondsPerItem(data.secondsPerItem ?? 60);

      if (data.activeAttempt) {
        const active: HydratedCseAttempt = data.activeAttempt;
        setAttempt(active);
        setRemainingSeconds(
          computeRemainingSeconds(active.endsAt, Date.now())
        );
        setStep("exam");
      } else {
        setStep("choose");
      }
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadChooserState();
  }, []);

  // Whole-exam countdown clock computed strictly from `endsAt - now`
  useEffect(() => {
    if (!attempt || attempt.status !== "in_progress") return;

    const tick = () => {
      const rem = computeRemainingSeconds(attempt.endsAt, Date.now());
      setRemainingSeconds(rem);

      if (rem <= 0) {
        // Auto time-up at 0:00!
        setTimeUpBanner(true);
        handleFinishExam("time_up");
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt?.attemptId, attempt?.status, attempt?.endsAt]);

  async function handleStartExam() {
    if (!pickedMode) return;
    setStarting(true);
    setError(null);
    setTimeUpBanner(false);

    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: pickedMode,
          track,
          category:
            pickedMode !== "vault_recovery" && selectedCategory !== "all"
              ? selectedCategory
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start the exam.");
        return;
      }

      setAttempt(data);
      setCurrentIndex(0);
      setRemainingSeconds(computeRemainingSeconds(data.endsAt, Date.now()));
      setStep("exam");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setStarting(false);
    }
  }

  async function handleChooseOption(questionId: string, optionId: string) {
    if (!attempt || attempt.status !== "in_progress") return;

    const prevFlagged = attempt.answers[questionId]?.flagged ?? false;
    // Optimistic UI update
    setAttempt((prev) =>
      prev
        ? {
            ...prev,
            answers: {
              ...prev.answers,
              [questionId]: { chosenOptionId: optionId, flagged: prevFlagged },
            },
          }
        : prev
    );

    // Save to server immediately as chosen (Section 4.3)
    try {
      const res = await fetch(`/api/quiz/${attempt.attemptId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          chosenOptionId: optionId,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setAttempt(updated);
      } else if (res.status === 400) {
        // Time expired on server
        await handleFinishExam("time_up");
      }
    } catch {}
  }

  async function handleToggleFlag(questionId: string) {
    if (!attempt || attempt.status !== "in_progress") return;

    const prev = attempt.answers[questionId] || {
      chosenOptionId: null,
      flagged: false,
    };
    const nextFlagged = !prev.flagged;

    setAttempt((curr) =>
      curr
        ? {
            ...curr,
            answers: {
              ...curr.answers,
              [questionId]: { ...prev, flagged: nextFlagged },
            },
          }
        : curr
    );

    try {
      const res = await fetch(`/api/quiz/${attempt.attemptId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          flagged: nextFlagged,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setAttempt(updated);
      }
    } catch {}
  }

  async function handleFinishExam(reason: "manual" | "time_up" = "manual") {
    if (!attempt || submitting) return;
    setSubmitting(true);
    setShowFinishConfirm(false);

    try {
      const res = await fetch(`/api/quiz/${attempt.attemptId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      if (res.ok) {
        const graded: HydratedCseAttempt = await res.json();
        setAttempt(graded);
        setTimeout(() => setTimeUpBanner(false), 2500);
      }
    } catch {
      setError("Could not finish the exam. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReportQuestion(questionId: string) {
    try {
      await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemType: "question",
          itemId: questionId,
        }),
      });
      setReportedIds((prev) => new Set(prev).add(questionId));
    } catch {}
  }

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#dedad0] bg-white p-12 text-center space-y-3">
        <div className="w-10 h-10 border-3 border-[#0d5c46] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-bold text-[#141e1b]">
          Loading Exam Terminal...
        </p>
      </div>
    );
  }

  if (error && step === "choose") {
    return (
      <div className="rounded-3xl border border-[#dedad0] bg-white p-10 text-center max-w-md mx-auto space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-700 mx-auto" />
        <p className="text-sm font-bold text-[#141e1b]">{error}</p>
        <button
          onClick={loadChooserState}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0d5c46] text-white text-xs font-bold cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  // ==========================================================================
  // STEP A: CHOOSE YOUR EXAM (Section 4.2)
  // ==========================================================================
  if (step === "choose") {
    const vaultQuestionCount = Math.min(20, Math.max(1, vaultCount));
    const vaultMinutes = Math.round((vaultQuestionCount * secondsPerItem) / 60);

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="border-b border-[#dfdcd2] pb-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141e1b]">
            Choose your exam
          </h1>
          <p className="text-sm text-[#5c6863] mt-1">
            Pick one of the three practice exams below. Nothing starts until you press Start Exam on the next step.
          </p>
        </div>

        {/* Subject Choice for Quickie & Standard */}
        <div className="rounded-2xl bg-white p-5 border border-[#dedad0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-extrabold text-[#141e1b]">
              Subject choice (for Quickie and Standard)
            </div>
            <p className="text-xs text-[#5c6863]">
              Practice all subjects together or focus on one subject.
            </p>
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm font-bold text-[#141e1b]"
          >
            <option value="all">All subjects</option>
            <option value="verbal">Verbal Ability</option>
            <option value="analytical">Analytical Ability</option>
            <option value="numerical">Numerical Ability</option>
            <option value="general_info">General Information</option>
            <option value="clerical">Clerical Operations</option>
          </select>
        </div>

        {/* Three Exam Mode Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Quickie */}
          <button
            type="button"
            onClick={() => {
              setPickedMode("quickie");
              setStep("confirm");
            }}
            className="text-left rounded-3xl bg-white p-6 border-2 border-[#dedad0] hover:border-[#0d5c46] shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-5 cursor-pointer"
          >
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0d5c46]/10 text-[#0d5c46] flex items-center justify-center">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#141e1b]">Quickie</h2>
                <p className="text-xs text-[#5c6863] mt-1">
                  Short practice, good for a commute
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#ece9e0] space-y-2">
              <div className="text-xs font-bold text-[#141e1b]">
                10 questions · 10 minutes · about 1 minute each
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0d5c46]">
                <span>Choose Quickie</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          {/* Card 2: Standard */}
          <button
            type="button"
            onClick={() => {
              setPickedMode("standard");
              setStep("confirm");
            }}
            className="text-left rounded-3xl bg-white p-6 border-2 border-[#dedad0] hover:border-[#0d5c46] shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-5 cursor-pointer"
          >
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0d5c46]/10 text-[#0d5c46] flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#141e1b]">Standard</h2>
                <p className="text-xs text-[#5c6863] mt-1">
                  Bigger practice, mixed subjects
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#ece9e0] space-y-2">
              <div className="text-xs font-bold text-[#141e1b]">
                50 questions · 50 minutes · about 1 minute each
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0d5c46]">
                <span>Choose Standard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          {/* Card 3: Vault Recovery */}
          <button
            type="button"
            disabled={vaultCount === 0}
            onClick={() => {
              if (vaultCount > 0) {
                setPickedMode("vault_recovery");
                setStep("confirm");
              }
            }}
            className={`text-left rounded-3xl p-6 border-2 transition-all flex flex-col justify-between space-y-5 ${
              vaultCount === 0
                ? "bg-[#ebe9e1]/70 border-[#dedad0] text-[#7c8580] cursor-not-allowed opacity-75"
                : "bg-white border-[#dedad0] hover:border-[#0d5c46] shadow-2xs hover:shadow-md cursor-pointer"
            }`}
          >
            <div className="space-y-3">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                  vaultCount === 0
                    ? "bg-[#dedad0] text-[#5c6863]"
                    : "bg-amber-500/15 text-amber-800"
                }`}
              >
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#141e1b]">
                  Vault Recovery
                </h2>
                <p className="text-xs text-[#5c6863] mt-1">
                  Only questions you got wrong before
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#dedad0] space-y-2">
              {vaultCount === 0 ? (
                <p className="text-xs font-semibold text-[#5c6863]">
                  Nothing here yet. Questions you miss will show up here.
                </p>
              ) : (
                <>
                  <div className="text-xs font-bold text-[#141e1b]">
                    {vaultQuestionCount} questions · {vaultMinutes} minutes · about 1 minute each
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0d5c46]">
                    <span>Choose Vault Recovery</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </>
              )}
            </div>
          </button>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // STEP B: START EXAM CONFIRMATION SCREEN (Section 4.2 Step B)
  // ==========================================================================
  if (step === "confirm" && pickedMode) {
    const itemCount =
      pickedMode === "standard"
        ? 50
        : pickedMode === "vault_recovery"
        ? Math.min(20, Math.max(1, vaultCount))
        : 10;
    const totalMins = Math.round((itemCount * secondsPerItem) / 60);
    const modeTitle =
      pickedMode === "standard"
        ? "Standard practice exam"
        : pickedMode === "vault_recovery"
        ? "Vault Recovery exam"
        : "Quickie practice exam";

    const subjectLabel =
      pickedMode === "vault_recovery"
        ? "Questions you got wrong before"
        : selectedCategory === "all"
        ? "All subjects"
        : CATEGORY_LABELS[selectedCategory as Category] || "All subjects";

    return (
      <div className="max-w-lg mx-auto py-6">
        <div className="rounded-3xl bg-white p-6 sm:p-8 border border-[#dedad0] shadow-xs space-y-6">
          <button
            type="button"
            onClick={() => setStep("choose")}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5c6863] hover:text-[#141e1b] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-[#141e1b]">
              {modeTitle}
            </h1>
            <p className="text-sm font-bold text-[#0d5c46]">
              {itemCount} questions · {totalMins} minutes · about 1 minute each
            </p>
            <p className="text-xs text-[#5c6863]">
              Subject: <strong className="text-[#141e1b]">{subjectLabel}</strong>
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-900 text-xs font-bold">
              {error}
            </div>
          )}

          <div className="p-4 rounded-2xl bg-[#f4f3ee] border border-[#e2dfd5] text-xs font-semibold text-[#1c2824]">
            The timer starts when you press Start Exam. It cannot be paused.
          </div>

          <button
            type="button"
            disabled={starting}
            onClick={handleStartExam}
            className="w-full min-h-[50px] py-3.5 px-6 rounded-2xl bg-[#0d5c46] hover:bg-[#094736] text-white font-extrabold text-base flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer disabled:opacity-50"
          >
            <span>{starting ? "Starting exam..." : "Start Exam"}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  if (!attempt || !attempt.hydratedQuestions?.length) {
    return null;
  }

  // ==========================================================================
  // RESULTS SCREEN (Section 4.4)
  // ==========================================================================
  if (attempt.status === "submitted" || attempt.status === "timed_out") {
    const score = attempt.score ?? 0;
    const isPass = score >= 80.0;
    const endedByTimeUp = attempt.status === "timed_out";
    const totalItems = attempt.hydratedQuestions.length;
    const correctCount = (attempt.perCategory || []).reduce(
      (s, c) => s + c.correct,
      0
    );
    const timeUsedSec = Math.max(
      0,
      Math.min(
        attempt.totalDurationSeconds,
        Math.round(
          (Date.parse(attempt.submittedAt || attempt.endsAt) -
            Date.parse(attempt.startedAt)) /
            1000
        )
      )
    );

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        {timeUpBanner && (
          <div className="p-4 rounded-2xl bg-rose-600 text-white font-extrabold text-center text-sm">
            Time&apos;s up! Your exam has ended.
          </div>
        )}

        {/* Results Banner */}
        <div className="rounded-3xl bg-[#0b1d18] text-white p-6 sm:p-8 border border-[#1a3b31] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <span
              className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold ${
                isPass
                  ? "bg-emerald-500 text-[#071511]"
                  : "bg-amber-400 text-[#0b1d18]"
              }`}
            >
              {isPass ? "Passed (80% or higher)" : "Not yet (Passing score is 80%)"}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Your exam results
            </h1>
            <p className="text-xs sm:text-sm text-[#b4cfc6]">
              You got {correctCount} out of {totalItems} right · Time used:{" "}
              {formatMmSs(timeUsedSec)}
              {endedByTimeUp ? " · Ended when time ran out" : ""}
            </p>
          </div>

          <div className="rounded-2xl bg-[#112a23] border border-[#20483c] p-5 text-center min-w-[150px]">
            <div className="text-4xl font-black text-white">
              {score.toFixed(1)}%
            </div>
            <div className="text-xs font-bold text-emerald-400 mt-1">
              {getPlainProgressLabel(score, totalItems)}
            </div>
          </div>
        </div>

        {/* Score Per Subject with Plain Words (Section 2 & 4.4) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(attempt.perCategory || []).map((cat) => {
            const label = getPlainProgressLabel(cat.percent, cat.total);
            return (
              <div
                key={cat.category}
                className="rounded-2xl bg-white p-4 border border-[#dedad0] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#141e1b]">
                    {CATEGORY_LABELS[cat.category]}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                      label === "On track"
                        ? "bg-emerald-500/15 text-emerald-900"
                        : label === "Getting there"
                        ? "bg-amber-500/20 text-amber-900"
                        : "bg-rose-500/15 text-rose-900"
                    }`}
                  >
                    {label}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-[#141e1b]">
                    {cat.percent.toFixed(0)}%
                  </span>
                  <span className="text-xs text-[#5c6863] font-semibold">
                    {cat.correct} of {cat.total} right
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Buttons: Practice again (main), Fix my mistakes, Back to dashboard */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setAttempt(null);
              setPickedMode(null);
              setStep("choose");
            }}
            className="min-h-[46px] px-6 py-3 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white font-extrabold text-sm cursor-pointer shadow-xs"
          >
            Practice again
          </button>
          <Link
            href="/vault"
            className="min-h-[46px] px-5 py-3 rounded-xl border border-[#d5d1c5] bg-white hover:bg-[#ebe9e1] text-[#141e1b] font-bold text-xs flex items-center"
          >
            Fix my mistakes
          </Link>
          <Link
            href="/"
            className="min-h-[46px] px-5 py-3 rounded-xl border border-[#d5d1c5] bg-white hover:bg-[#ebe9e1] text-[#5c6863] hover:text-[#141e1b] font-bold text-xs flex items-center"
          >
            Back to dashboard
          </Link>
        </div>

        {/* Review Every Question */}
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold text-[#141e1b]">
            Review every question
          </h2>

          {attempt.hydratedQuestions.map((q, idx) => {
            const chosenId = attempt.answers[q.questionId]?.chosenOptionId ?? null;
            const isCorrect =
              chosenId !== null && chosenId === q.correctOptionId;
            const isReported = reportedIds.has(q.questionId);

            return (
              <div
                key={q.questionId}
                className="rounded-2xl bg-white p-6 border border-[#dedad0] space-y-4"
              >
                <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#0b1d18] text-white font-bold">
                      Question {idx + 1}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#f4f3ee] text-[#141e1b] border border-[#e2dfd5] font-bold">
                      {CATEGORY_LABELS[q.category]}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-lg font-extrabold ${
                        isCorrect
                          ? "bg-emerald-500/15 text-emerald-900"
                          : "bg-rose-500/15 text-rose-900"
                      }`}
                    >
                      {isCorrect
                        ? "Right"
                        : chosenId
                        ? "Wrong (added to Mistake Vault)"
                        : "Unanswered (added to Mistake Vault)"}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={isReported}
                    onClick={() => handleReportQuestion(q.questionId)}
                    className="text-xs font-bold text-[#5c6863] hover:text-rose-800 underline cursor-pointer disabled:no-underline disabled:opacity-60"
                  >
                    {isReported ? "Problem reported" : "Report a problem"}
                  </button>
                </div>

                {q.passageText && (
                  <div className="p-4 rounded-xl bg-[#f4f3ee] border border-[#e2dfd5] text-xs text-[#1c2824] whitespace-pre-line">
                    {q.passageText}
                  </div>
                )}

                <p className="text-sm sm:text-base font-bold text-[#141e1b] whitespace-pre-line">
                  {q.stem}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt) => {
                    const isPicked = chosenId === opt.id;
                    const isRight = q.correctOptionId === opt.id;

                    return (
                      <div
                        key={opt.id}
                        className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                          isRight
                            ? "bg-emerald-500/10 border-emerald-600 font-bold text-emerald-950"
                            : isPicked
                            ? "bg-rose-500/10 border-rose-500 font-bold text-rose-950"
                            : "bg-[#f8f7f3] border-[#e5e2d9] text-[#5c6863]"
                        }`}
                      >
                        <span>{opt.text}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {isPicked && (
                            <span className="px-2 py-0.5 rounded bg-[#141e1b] text-white text-[10px] font-bold">
                              What you picked
                            </span>
                          )}
                          {isRight && (
                            <span className="px-2 py-0.5 rounded bg-[#0d5c46] text-white text-[10px] font-bold">
                              Right answer
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <div className="p-4 rounded-xl bg-[#f4f3ee] border border-[#e2dfd5] text-xs space-y-1">
                    <div className="font-extrabold text-[#0d5c46]">
                      Why this is the right answer:
                    </div>
                    <p className="text-[#1c2824] leading-relaxed">
                      {q.explanation}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==========================================================================
  // ACTIVE EXAM SCREEN: ONE COUNTDOWN FOR THE WHOLE EXAM (Section 4.3)
  // ==========================================================================
  const questions = attempt.hydratedQuestions;
  const currentQ: HydratedExamQuestion =
    questions[currentIndex] || questions[0];
  const currentAnswer = attempt.answers[currentQ.questionId] || {
    chosenOptionId: null,
    flagged: false,
  };

  const totalCount = questions.length;
  const answeredCount = Object.values(attempt.answers).filter(
    (a) => Boolean(a.chosenOptionId)
  ).length;
  const unansweredCount = totalCount - answeredCount;

  // Clock colors (Section 4.3): amber when <= 20% left, red in the last minute (<= 60s)
  const isRedClock = remainingSeconds <= 60;
  const isAmberClock =
    !isRedClock && remainingSeconds <= attempt.totalDurationSeconds * 0.2;

  return (
    <div className="space-y-6">
      {timeUpBanner && (
        <div className="p-4 rounded-2xl bg-rose-600 text-white font-extrabold text-center text-base">
          Time&apos;s up!
        </div>
      )}

      {/* Top Exam Bar: Whole-Exam Countdown Clock + Finish Exam Button */}
      <div className="rounded-3xl bg-[#0b1d18] text-white p-4 sm:px-6 border border-[#1a3b31] flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div
            className={`px-4 py-2 rounded-2xl font-mono text-xl sm:text-2xl font-black flex items-center gap-2 border ${
              isRedClock
                ? "bg-rose-600 text-white border-rose-400"
                : isAmberClock
                ? "bg-amber-500 text-[#0b1d18] border-amber-300"
                : "bg-[#112a23] text-emerald-300 border-[#20483c]"
            }`}
          >
            <Clock className="w-5 h-5" />
            <span data-testid="exam-countdown-clock">
              {formatMmSs(remainingSeconds)}
            </span>
          </div>
          <div className="text-xs text-[#b4cfc6]">
            <div className="font-bold text-white">Time left for whole exam</div>
            <div>
              {answeredCount} of {totalCount} answered
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowFinishConfirm(true)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
        >
          Finish exam
        </button>
      </div>

      {/* 2-Column Split Exam Layout: Question Card + Question Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Question Sheet */}
        <div className="lg:col-span-8 rounded-3xl bg-white border border-[#dedad0] shadow-xs overflow-hidden">
          <div className="px-6 py-4 bg-[#faf9f5] border-b border-[#ece9e0] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-[#0b1d18] text-white text-xs font-extrabold">
                Question {currentIndex + 1} of {totalCount}
              </span>
              <span className="px-3 py-1 rounded-lg bg-[#0d5c46]/10 text-[#0d5c46] text-xs font-bold">
                {CATEGORY_LABELS[currentQ.category]}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleToggleFlag(currentQ.questionId)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                currentAnswer.flagged
                  ? "bg-amber-500/20 border-amber-600/40 text-amber-900"
                  : "bg-white border-[#dedad0] text-[#5c6863] hover:text-[#141e1b]"
              }`}
            >
              <Flag
                className={`w-3.5 h-3.5 ${
                  currentAnswer.flagged ? "fill-amber-600 text-amber-700" : ""
                }`}
              />
              <span>{currentAnswer.flagged ? "Flagged" : "Flag"}</span>
            </button>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {currentQ.passageText && (
              <div className="p-4 rounded-2xl bg-[#f4f3ee] border border-[#e2dfd5] text-xs sm:text-sm text-[#1c2824] leading-relaxed whitespace-pre-line">
                {currentQ.passageText}
              </div>
            )}

            <div className="text-base sm:text-lg font-bold text-[#141e1b] leading-relaxed whitespace-pre-line">
              {currentQ.stem}
            </div>

            <div className="space-y-3">
              {currentQ.options.map((opt) => {
                const isSelected = currentAnswer.chosenOptionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      handleChooseOption(currentQ.questionId, opt.id)
                    }
                    className={`w-full min-h-[52px] text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between gap-3 text-sm ${
                      isSelected
                        ? "bg-[#0d5c46]/[0.08] border-[#0d5c46] text-[#141e1b] font-bold shadow-2xs"
                        : "bg-white hover:bg-[#faf9f5] border-[#e5e2d9] hover:border-[#0d5c46]/50 text-[#141e1b] font-medium"
                    }`}
                  >
                    <span className="leading-snug">{opt.text}</span>
                    {isSelected && (
                      <CheckCircle2 className="w-5 h-5 text-[#0d5c46] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bottom Back & Next Buttons */}
            <div className="pt-5 border-t border-[#ece9e0] flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() =>
                  setCurrentIndex((prev) => Math.max(0, prev - 1))
                }
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-white hover:bg-[#f4f3ee] disabled:opacity-40 text-xs font-bold text-[#141e1b] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              {currentIndex < totalCount - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((prev) =>
                      Math.min(totalCount - 1, prev + 1)
                    )
                  }
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowFinishConfirm(true)}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Finish exam</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right 4 Columns: Question Map */}
        <div className="lg:col-span-4 rounded-3xl bg-white p-5 border border-[#dedad0] shadow-2xs space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#141e1b]">
            Question map
          </h3>

          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const ans = attempt.answers[q.questionId];
              const isAnswered = Boolean(ans?.chosenOptionId);
              const isFlagged = Boolean(ans?.flagged);
              const isCurrent = idx === currentIndex;

              return (
                <button
                  key={q.questionId}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`min-h-[44px] rounded-xl font-extrabold text-xs flex items-center justify-center border transition-all cursor-pointer ${
                    isCurrent ? "ring-2 ring-[#0b1d18] ring-offset-1" : ""
                  } ${
                    isFlagged
                      ? "bg-amber-500/20 text-amber-950 border-amber-600/40"
                      : isAnswered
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
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0d5c46] inline-block" />{" "}
              Answered
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#f4f3ee] border border-[#dedad0] inline-block" />{" "}
              Not answered
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />{" "}
              Flagged
            </span>
          </div>
        </div>
      </div>

      {/* Finish Early Confirmation Dialog (Section 4.3) */}
      {showFinishConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#dedad0] rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-extrabold text-[#141e1b]">
              {unansweredCount > 0
                ? `You have ${unansweredCount} unanswered ${
                    unansweredCount === 1 ? "question" : "questions"
                  }. Finish now?`
                : "Finish your exam now?"}
            </h3>
            <p className="text-xs text-[#5c6863]">
              Unanswered questions count as wrong and will be added to your Mistake Vault.
            </p>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowFinishConfirm(false)}
                className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl border border-[#d5d1c5] text-xs font-bold text-[#141e1b] hover:bg-[#f4f3ee] cursor-pointer"
              >
                Keep working
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleFinishExam("manual")}
                className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Finishing..." : "Finish now"}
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
          Loading Exam Terminal...
        </div>
      }
    >
      <ExamTerminalContent />
    </Suspense>
  );
}
