"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Scale,
  Zap,
  Layers,
  ShieldAlert,
  BookOpen,
  ArrowUpRight,
  ArrowRight,
  Calculator,
  FileText,
  BrainCircuit,
  Landmark,
  FolderCheck,
  AlertCircle,
  Compass,
} from "lucide-react";
import {
  getPlainProgressLabel,
  chooseTodayAction,
  DashboardSubjectStat,
} from "@/lib/plain-words";

interface DashboardData {
  overallAccuracy: number;
  overallPassed: boolean;
  totalAttempts: number;
  totalQuestionsAvailable: number;
  activeMistakes: number;
  graduatedMistakes: number;
  totalFlashcards: number;
  subjectStats: DashboardSubjectStat[];
}

const DOMAIN_CONFIG: Record<
  string,
  {
    weight: string;
    icon: typeof FileText;
    accentBg: string;
    accentText: string;
    topics: string[];
  }
> = {
  verbal: {
    weight: "35% of exam",
    icon: FileText,
    accentBg: "bg-teal-900/10",
    accentText: "text-teal-800",
    topics: [
      "Vocabulary & Antonyms",
      "Subject-Verb Agreement",
      "Paragraph Organization",
      "Reading Comprehension",
    ],
  },
  numerical: {
    weight: "25% of exam",
    icon: Calculator,
    accentBg: "bg-amber-600/10",
    accentText: "text-amber-800",
    topics: [
      "Rate, Work & Age Problems",
      "Ratio & Proportion",
      "Percentages",
      "Fractions & Decimals",
    ],
  },
  analytical: {
    weight: "25% of exam",
    icon: BrainCircuit,
    accentBg: "bg-emerald-900/10",
    accentText: "text-emerald-800",
    topics: [
      "Logic & Conclusions",
      "Number & Letter Series",
      "Word Analogies",
      "Assumptions",
    ],
  },
  gen_info: {
    weight: "15% of exam",
    icon: Landmark,
    accentBg: "bg-stone-900/10",
    accentText: "text-stone-800",
    topics: [
      "R.A. 6713 Code of Conduct",
      "1987 Constitution",
      "Peace & Human Rights",
      "Environmental Protection",
    ],
  },
  clerical: {
    weight: "25% Sub-Prof",
    icon: FolderCheck,
    accentBg: "bg-orange-700/10",
    accentText: "text-orange-800",
    topics: [
      "Alphabetical Filing",
      "Filing Procedures",
      "Spelling",
      "Clerical Checking",
    ],
  },
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stats");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not load your dashboard.");
        setLoading(false);
        return;
      }
      setData(json);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#dedad0] bg-white p-12 text-center space-y-3">
        <div className="w-10 h-10 border-3 border-[#0d5c46] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-bold text-[#141e1b]">
          Loading your dashboard...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-[#dedad0] bg-white p-10 text-center max-w-md mx-auto space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-700 mx-auto" />
        <p className="text-sm font-bold text-[#141e1b]">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0d5c46] text-white text-xs font-bold cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  const overall = data?.overallAccuracy ?? 0;
  const totalAttempts = data?.totalAttempts ?? 0;
  const activeMistakes = data?.activeMistakes ?? 0;
  const graduatedMistakes = data?.graduatedMistakes ?? 0;
  const totalQuestions = data?.totalQuestionsAvailable ?? 12;
  const totalFlashcards = data?.totalFlashcards ?? 8;
  const subjectStats = data?.subjectStats ?? [];

  const todayAction = chooseTodayAction({
    totalAttempts,
    activeMistakes,
    subjectStats,
  });

  // Radial SVG Gauge math
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.min(100, overall) / 100) * circumference;

  return (
    <div className="space-y-8">
      {/* Top Workspace Header (Section 2 & 4.1) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#dfdcd2] pb-5">
        <div>
          <div className="text-xs font-semibold text-[#0d5c46] mb-1">
            Philippine Civil Service Examination • Career Service Eligibility
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141e1b]">
            Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/quiz"
            className="inline-flex min-h-[44px] items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white text-xs font-bold transition-colors shadow-sm"
          >
            <Zap className="w-3.5 h-3.5 text-amber-300" />
            <span>Quick practice (10 questions)</span>
          </Link>
        </div>
      </div>

      {/* ONE BIG CARD AT THE TOP: "What should I do today?" (Section 4.1) */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border-2 border-[#0d5c46] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0d5c46]">
            <Compass className="w-4 h-4" />
            <span>What should I do today?</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#141e1b]">
            {todayAction.buttonText}
          </h2>
          <p className="text-xs sm:text-sm text-[#5c6863] leading-relaxed">
            {todayAction.description}
          </p>
        </div>

        <Link
          href={todayAction.href}
          className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#0d5c46] hover:bg-[#094736] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-xs shrink-0"
        >
          <span>{todayAction.buttonText}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* BENTO HERO GRID: 7 Cols Score Overview + 5 Cols Study Tiles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 Cols: Deep Obsidian Emerald Score Overview */}
        <div className="lg:col-span-7 rounded-3xl bg-[#0b1d18] text-white p-6 sm:p-8 border border-[#1a3b31] shadow-md flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-16 -bottom-16 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
            <div className="space-y-3 max-w-md">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#14332a] border border-emerald-500/30 text-amber-300 text-xs font-bold">
                <Scale className="w-3.5 h-3.5" />
                <span>Passing score: 80%</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-white">
                {totalAttempts === 0
                  ? "Take your first practice exam"
                  : overall >= 80
                    ? "On track for the 80% passing score"
                    : "Keep practicing toward 80%"}
              </h2>

              <p className="text-xs sm:text-sm text-[#c2dad2] leading-relaxed">
                Practice with short 10-question quizzes or 50-question exams, study flashcards, and clear the questions you missed.
              </p>
            </div>

            {/* Radial SVG Score Ring (Section 2: "Your score so far" / "0 exams taken") */}
            <div className="flex flex-col items-center justify-center bg-[#102922] border border-[#1f473b] rounded-2xl p-4 shrink-0 self-start sm:self-center">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    stroke="#193b31"
                    strokeWidth="10"
                    fill="transparent"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    stroke={overall >= 80 ? "#10b981" : "#f59e0b"}
                    strokeWidth="10"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                  <span className="text-2xl font-black tracking-tight text-white">
                    {`${overall.toFixed(1)}%`}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-300">
                    Your score so far
                  </span>
                </div>
              </div>
              <div className="text-xs font-semibold text-[#c2dad2] mt-1.5">
                {totalAttempts} {totalAttempts === 1 ? "exam taken" : "exams taken"}
              </div>
            </div>
          </div>

          {/* Bottom Bar inside Hero Card: Opens the Exam Chooser (Section 2 & 4.2) */}
          <div className="mt-6 pt-5 border-t border-[#1b3b31] flex flex-wrap items-center justify-between gap-3 relative z-10">
            <Link
              href="/quiz"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b1d18] font-extrabold text-xs inline-flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Choose a practice exam</span>
            </Link>

            <Link
              href="/feed"
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#15342b] hover:bg-[#1c4338] text-white border border-emerald-500/30 font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Read Study Feed</span>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
            </Link>
          </div>
        </div>

        {/* Right 5 Cols: Bento Stack */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          {/* Tile 1: Flashcards */}
          <Link
            href="/flashcards"
            className="group rounded-3xl bg-white p-6 border border-[#dedad0] hover:border-[#0d5c46] shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-500/15 px-2.5 py-0.5 rounded-md">
                  <Layers className="w-3 h-3" /> Flashcards
                </span>
                <h3 className="text-lg font-extrabold text-[#141e1b] group-hover:text-[#0d5c46] transition-colors">
                  Review today&apos;s flashcards
                </h3>
                <p className="text-xs text-[#5c6863] leading-relaxed">
                  Practice key facts from R.A. 6713, the 1987 Constitution, vocabulary, and math formulas.
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#f4f3ee] group-hover:bg-[#0d5c46] text-[#141e1b] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#ece9e0] flex items-center justify-between text-xs font-bold text-[#0d5c46]">
              <span>{totalFlashcards} cards available</span>
              <span>Start flashcards →</span>
            </div>
          </Link>

          {/* Tile 2 & 3 Split: Mistake Vault & Law Codex */}
          <div className="grid grid-cols-2 gap-4">
            <Link
              href="/vault"
              className="group rounded-3xl bg-white p-5 border border-[#dedad0] hover:border-rose-700/50 shadow-2xs transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-700 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/10 text-rose-800 text-right">
                  Questions you got wrong
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-black text-[#141e1b]">
                  {activeMistakes}
                </div>
                <div className="text-xs font-bold text-[#141e1b] mt-0.5">
                  Mistake Vault
                </div>
                <div className="text-[11px] text-[#5c6863]">
                  {graduatedMistakes} cleared so far
                </div>
              </div>
            </Link>

            <Link
              href="/reviewer"
              className="group rounded-3xl bg-white p-5 border border-[#dedad0] hover:border-[#0d5c46] shadow-2xs transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-[#0d5c46]/10 text-[#0d5c46] flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#0d5c46]/10 text-[#0d5c46]">
                  Study notes
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-black text-[#141e1b]">
                  {totalQuestions}
                </div>
                <div className="text-xs font-bold text-[#141e1b] mt-0.5">
                  Law & Syllabus Codex
                </div>
                <div className="text-[11px] text-[#5c6863]">
                  Lessons & study guides
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* YOUR PROGRESS BY SUBJECT (Section 2) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-[#141e1b]">
              Your progress by subject
            </h2>
            <p className="text-xs text-[#5c6863]">
              Passing score is 80%. Pick any subject below to start a 10-question practice.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-[#5c6863]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0d5c46]" /> On track
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Needs practice
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subjectStats.map((sub) => {
            const cfg = DOMAIN_CONFIG[sub.id] || DOMAIN_CONFIG.gen_info;
            const Icon = cfg.icon;
            const hasData = sub.totalAnswered > 0;
            const acc = sub.accuracy;
            const isPass = acc >= 80.0;
            const statusWord = getPlainProgressLabel(acc, sub.totalAnswered);
            const categoryParam =
              sub.id === "gen_info" ? "general_info" : sub.id;

            return (
              <div
                key={sub.id}
                className="rounded-2xl bg-white p-5 border border-[#dedad0] hover:border-[#0d5c46]/60 shadow-2xs transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl ${cfg.accentBg} ${cfg.accentText} flex items-center justify-center shrink-0`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-extrabold text-base text-[#141e1b]">
                            {sub.name}
                          </h3>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#f4f3ee] text-[#5c6863] border border-[#e2dfd5]">
                            {cfg.weight}
                          </span>
                        </div>
                        <p className="text-xs text-[#5c6863]">
                          {hasData
                            ? `${sub.totalAnswered} questions answered`
                            : "Not started yet"}
                        </p>
                      </div>
                    </div>

                    {/* Word + Percentage Badge (Section 2: Every subject shows a word as well as a percent) */}
                    <div className="text-right shrink-0">
                      <span
                        className={`text-xs font-extrabold px-2.5 py-1 rounded-xl border inline-block ${!hasData
                          ? "bg-[#f4f3ee] text-[#5c6863] border-[#e2dfd5]"
                          : isPass
                            ? "bg-emerald-500/10 text-emerald-800 border-emerald-500/30"
                            : "bg-amber-500/15 text-amber-900 border-amber-500/30"
                          }`}
                      >
                        {statusWord} · {hasData ? `${acc.toFixed(1)}%` : "0%"}
                      </span>
                    </div>
                  </div>

                  {/* Topic Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {cfg.topics.map((t) => (
                      <span
                        key={t}
                        className="text-[11px] font-medium px-2.5 py-0.5 rounded-lg bg-[#f7f6f2] text-[#49544f] border border-[#e6e4dc]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Progress Bar & Practice Link */}
                <div className="space-y-2 pt-2 border-t border-[#f0eee8]">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#5c6863]">
                    <span>{statusWord}</span>
                    <span className="text-[#0d5c46] font-bold">
                      Passing score: 80%
                    </span>
                  </div>

                  <div className="relative w-full h-3 bg-[#ebe9e1] rounded-full overflow-hidden p-0.5">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${!hasData
                        ? "bg-stone-300"
                        : isPass
                          ? "bg-[#0d5c46]"
                          : "bg-amber-500"
                        }`}
                      style={{
                        width: `${Math.min(
                          100,
                          hasData ? Math.max(5, acc) : 0
                        )}%`,
                      }}
                    />
                    <div
                      className="absolute top-0 bottom-0 left-[80%] w-0.5 bg-[#141e1b] z-10"
                      title="Passing score: 80%"
                    />
                  </div>

                  <div className="pt-1 flex items-center justify-between">
                    <span className="text-[11px] text-[#5c6863]">
                      {isPass
                        ? "You are on track in this subject"
                        : "Practice this subject to reach 80%"}
                    </span>
                    <Link
                      href={`/quiz?category=${encodeURIComponent(categoryParam)}`}
                      className="inline-flex min-h-[36px] items-center gap-1 text-xs font-extrabold text-[#0d5c46] hover:underline"
                    >
                      <span>Practice 10 questions</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
