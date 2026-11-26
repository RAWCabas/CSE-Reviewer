"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Scale,
  Zap,
  Clock,
  Layers,
  ShieldAlert,
  BookOpen,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Calculator,
  FileText,
  BrainCircuit,
  Landmark,
  FolderCheck,
  SlidersHorizontal,
} from "lucide-react";

interface SubjectStat {
  id: string;
  name: string;
  accuracy: number;
  totalAnswered: number;
  passed: boolean;
}

interface DashboardData {
  overallAccuracy: number;
  overallPassed: boolean;
  totalAttempts: number;
  totalQuestionsAvailable: number;
  activeMistakes: number;
  graduatedMistakes: number;
  totalFlashcards: number;
  subjectStats: SubjectStat[];
}

const DOMAIN_CONFIG: Record<
  string,
  {
    weight: string;
    icon: any;
    accentBg: string;
    accentText: string;
    barColor: string;
    topics: string[];
  }
> = {
  verbal: {
    weight: "35% CSC Weight",
    icon: FileText,
    accentBg: "bg-teal-900/10",
    accentText: "text-teal-800",
    barColor: "bg-teal-700",
    topics: ["Vocabulary & Antonyms", "Subject-Verb Agreement", "Paragraph Organization", "Reading Comprehension"],
  },
  numerical: {
    weight: "25% CSC Weight",
    icon: Calculator,
    accentBg: "bg-amber-600/10",
    accentText: "text-amber-800",
    barColor: "bg-amber-600",
    topics: ["Rate, Work & Age Problems", "Ratio & Proportion", "Percentages", "Fractions & Decimals"],
  },
  analytical: {
    weight: "25% CSC Weight",
    icon: BrainCircuit,
    accentBg: "bg-emerald-900/10",
    accentText: "text-emerald-800",
    barColor: "bg-emerald-700",
    topics: ["Formal Syllogisms", "Number & Letter Series", "Word Analogies", "Logical Assumptions"],
  },
  gen_info: {
    weight: "15% CSC Weight",
    icon: Landmark,
    accentBg: "bg-stone-900/10",
    accentText: "text-stone-800",
    barColor: "bg-[#0d5c46]",
    topics: ["R.A. 6713 Code of Ethics", "1987 Constitution", "Peace & Human Rights", "Environmental Laws"],
  },
  clerical: {
    weight: "25% Sub-Prof",
    icon: FolderCheck,
    accentBg: "bg-orange-700/10",
    accentText: "text-orange-800",
    barColor: "bg-orange-700",
    topics: ["Alphabetizing Rules", "Filing Procedures", "Orthography & Spelling", "Clerical Checking"],
  },
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/stats")
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load stats:", err);
        setLoading(false);
      });
  }, []);

  const overall = data?.overallAccuracy ?? 0;
  const totalAttempts = data?.totalAttempts ?? 0;
  const activeMistakes = data?.activeMistakes ?? 0;
  const graduatedMistakes = data?.graduatedMistakes ?? 0;
  const totalQuestions = data?.totalQuestionsAvailable ?? 12;
  const totalFlashcards = data?.totalFlashcards ?? 8;

  // Radial SVG Gauge math
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, overall) / 100) * circumference;

  return (
    <div className="space-y-8">
      {/* Top Workspace Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#dfdcd2] pb-5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#0d5c46] mb-1">
            Philippine Civil Service Examination • Career Service Eligibility
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141e1b]">
            Examinee Command Center
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#d5d1c5] bg-white hover:bg-[#ebe9e1] text-xs font-bold text-[#1c2824] transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0d5c46]" />
            <span>Curate Question Bank</span>
          </Link>
          <Link
            href="/quiz?type=sprint"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white text-xs font-bold transition-colors shadow-sm"
          >
            <Zap className="w-3.5 h-3.5 text-amber-300" />
            <span>Quick 10-Item Sprint</span>
          </Link>
        </div>
      </div>

      {/* BENTO HERO GRID: 7 Cols Dark Forest Telemetry + 5 Cols Action Tiles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 Cols: Deep Obsidian Emerald Readiness Telemetry */}
        <div className="lg:col-span-7 rounded-3xl bg-[#0b1d18] text-white p-6 sm:p-8 border border-[#1a3b31] shadow-md flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-16 -bottom-16 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
            <div className="space-y-3 max-w-md">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#14332a] border border-emerald-500/30 text-amber-300 text-[11px] font-bold tracking-wide uppercase">
                <Scale className="w-3.5 h-3.5" />
                <span>CSC 80.00% Statutory Benchmark</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-white">
                {totalAttempts === 0
                  ? "Establish Your Baseline Rating"
                  : overall >= 80
                  ? "Eligibility Standard Achieved"
                  : "Building Toward 80.0% Eligibility"}
              </h2>

              <p className="text-xs sm:text-sm text-[#9cbab0] leading-relaxed">
                Instead of exhausting 3-hour marathons every day, build mastery with{" "}
                <strong className="text-white">10-item commute sprints</strong> and{" "}
                <strong className="text-white">50-item proportional mocks</strong>.
              </p>
            </div>

            {/* Radial SVG Readiness Gauge */}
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
                    strokeDashoffset={loading ? circumference : strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-black tracking-tight text-white">
                    {loading ? "—" : `${overall.toFixed(1)}%`}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Target 80%
                  </span>
                </div>
              </div>
              <div className="text-[11px] font-semibold text-[#8ab0a3] mt-1">
                {totalAttempts} {totalAttempts === 1 ? "Exam" : "Exams"} Graded
              </div>
            </div>
          </div>

          {/* Bottom Bar inside Hero Card */}
          <div className="mt-6 pt-5 border-t border-[#1b3b31] flex flex-wrap items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-3">
              <Link
                href="/quiz?type=sprint"
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b1d18] font-extrabold text-xs inline-flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>10-Item Quickie (12m)</span>
              </Link>
              <Link
                href="/quiz?type=mini_mock"
                className="px-4 py-2.5 rounded-xl bg-[#15342b] hover:bg-[#1c4338] text-white border border-emerald-500/30 font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
              >
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                <span>50-Item Mini-Mock (60m)</span>
              </Link>
            </div>

            <span className="text-[11px] text-[#7fa397] font-medium">
              67s/item official CSC pacing ring active
            </span>
          </div>
        </div>

        {/* Right 5 Cols: Bento Stack */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          {/* Tile 1: Active Recall Flashcard Decks */}
          <Link
            href="/flashcards"
            className="group rounded-3xl bg-white p-6 border border-[#dedad0] hover:border-[#0d5c46] shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-500/15 px-2.5 py-0.5 rounded-md">
                  <Layers className="w-3 h-3" /> Leitner Spaced Repetition
                </span>
                <h3 className="text-lg font-extrabold text-[#141e1b] group-hover:text-[#0d5c46] transition-colors">
                  2-Minute Flashcard Flip Decks
                </h3>
                <p className="text-xs text-[#5c6863] leading-relaxed">
                  Memorize R.A. 6713 deadlines, 1987 Constitution articles, and high-frequency vocabulary roots.
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#f4f3ee] group-hover:bg-[#0d5c46] text-[#141e1b] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#ece9e0] flex items-center justify-between text-xs font-bold text-[#0d5c46]">
              <span>{totalFlashcards} Active Recall Cards Ready</span>
              <span>Flip Deck →</span>
            </div>
          </Link>

          {/* Tile 2 & 3 Split: Mistake Vault & Evergreen Bank */}
          <div className="grid grid-cols-2 gap-4">
            <Link
              href="/vault"
              className="group rounded-3xl bg-white p-5 border border-[#dedad0] hover:border-rose-700/50 shadow-2xs transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-700 flex items-center justify-center">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-rose-500/10 text-rose-800">
                  2-Strike Rule
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-black text-[#141e1b]">{activeMistakes}</div>
                <div className="text-xs font-bold text-[#141e1b] mt-0.5">Mistake Vault</div>
                <div className="text-[11px] text-[#5c6863]">
                  {graduatedMistakes} items graduated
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
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#0d5c46]/10 text-[#0d5c46]">
                  Evergreen
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-black text-[#141e1b]">{totalQuestions}</div>
                <div className="text-xs font-bold text-[#141e1b] mt-0.5">Law & Math Bank</div>
                <div className="text-[11px] text-[#5c6863]">Syllabus Codex & Notes</div>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* CATEGORY & SUBTEST PROGRESS BARS MATRIX */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-[#141e1b]">
              Category & Topic Mastery Matrix
            </h2>
            <p className="text-xs text-[#5c6863]">
              Each Civil Service subtest is tracked against the 80.00% passing mark. Click any domain to launch a focused 10-item sprint.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-[#5c6863]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0d5c46]" /> ≥80% Passing
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> &lt;80% Needs Drill
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(data?.subjectStats ?? []).map((sub) => {
            const cfg = DOMAIN_CONFIG[sub.id] || DOMAIN_CONFIG.gen_info;
            const Icon = cfg.icon;
            const hasData = sub.totalAnswered > 0;
            const acc = sub.accuracy;
            const isPass = acc >= 80.0;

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
                        <div className="flex items-center gap-2">
                          <h3 className="font-extrabold text-base text-[#141e1b]">
                            {sub.name}
                          </h3>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#f4f3ee] text-[#5c6863] border border-[#e2dfd5]">
                            {cfg.weight}
                          </span>
                        </div>
                        <p className="text-xs text-[#5c6863]">
                          {hasData
                            ? `${sub.totalAnswered} items evaluated`
                            : "No baseline items graded yet"}
                        </p>
                      </div>
                    </div>

                    {/* Percentage Badge */}
                    <div className="text-right">
                      <span
                        className={`text-sm font-black px-2.5 py-1 rounded-xl border inline-block ${
                          !hasData
                            ? "bg-[#f4f3ee] text-[#5c6863] border-[#e2dfd5]"
                            : isPass
                            ? "bg-emerald-500/10 text-emerald-800 border-emerald-500/30"
                            : "bg-amber-500/15 text-amber-900 border-amber-500/30"
                        }`}
                      >
                        {hasData ? `${acc.toFixed(1)}%` : "0.0%"}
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

                {/* Progress Bar & Drill Trigger */}
                <div className="space-y-2 pt-2 border-t border-[#f0eee8]">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#5c6863]">
                    <span>Subtest Readiness Gauge</span>
                    <span className="text-[#0d5c46] font-bold">80% CSC Pass Line</span>
                  </div>

                  <div className="relative w-full h-3 bg-[#ebe9e1] rounded-full overflow-hidden p-0.5">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        !hasData
                          ? "bg-stone-300"
                          : isPass
                          ? "bg-[#0d5c46]"
                          : "bg-amber-500"
                      }`}
                      style={{
                        width: `${Math.min(100, hasData ? Math.max(5, acc) : 0)}%`,
                      }}
                    />
                    {/* 80% Benchmark Marker */}
                    <div
                      className="absolute top-0 bottom-0 left-[80%] w-0.5 bg-[#141e1b] z-10"
                      title="80.00% Passing Threshold"
                    />
                  </div>

                  <div className="pt-1 flex items-center justify-between">
                    <span className="text-[11px] text-[#5c6863]">
                      {isPass
                        ? "Meets Civil Service Commission standard"
                        : "Recommended: 10-item targeted subtest drill"}
                    </span>
                    <Link
                      href={`/quiz?type=sprint&subject=${sub.id}`}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0d5c46] hover:underline"
                    >
                      <span>Practice 10 Items</span>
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
