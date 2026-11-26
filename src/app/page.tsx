"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  FolderArchive,
  Clock,
  ArrowRight,
  Layers,
  BookOpen,
  SlidersHorizontal,
  Target,
  Zap,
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

const SUBJECT_META: Record<string, { weight: string; desc: string }> = {
  verbal: {
    weight: "35% Exam Weight",
    desc: "Vocabulary, Grammar & Correct Usage, Paragraph Organization, Reading Comprehension",
  },
  analytical: {
    weight: "25% Exam Weight",
    desc: "Syllogisms, Formal Logic, Assumptions, Word Analogies, and Data Sufficiency",
  },
  numerical: {
    weight: "25% Exam Weight",
    desc: "Word Problems (Rate, Age, Work), Ratio & Proportion, Percentages, and Fractions",
  },
  gen_info: {
    weight: "15% Exam Weight",
    desc: "1987 Philippine Constitution, R.A. 6713 Code of Ethics, Human Rights & Ecology",
  },
  clerical: {
    weight: "25% Sub-Prof Weight",
    desc: "Alphabetizing, Filing Procedures, Spelling, and Clerical Detail Verification",
  },
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "passing" | "focus">("all");

  useEffect(() => {
    fetch("/api/stats")
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load dashboard stats:", err);
        setLoading(false);
      });
  }, []);

  const overall = data?.overallAccuracy ?? 0;
  const totalAttempts = data?.totalAttempts ?? 0;
  const activeMistakes = data?.activeMistakes ?? 0;
  const graduatedMistakes = data?.graduatedMistakes ?? 0;
  const totalBank = (data?.totalQuestionsAvailable ?? 0) + (data?.totalFlashcards ?? 0);

  const weakSubjects = (data?.subjectStats ?? []).filter(
    (s) => s.totalAnswered > 0 && s.accuracy < 80
  );

  const filteredSubjects = (data?.subjectStats ?? []).filter((s) => {
    if (filter === "passing") return s.totalAnswered > 0 && s.accuracy >= 80;
    if (filter === "focus") return s.totalAnswered === 0 || s.accuracy < 80;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Executive Header Banner - Fitme Design Language */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-card border shadow-2xs">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>CSC Eligibility Pipeline Active</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Exam Readiness & Analytics
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Benchmark your performance against the official{" "}
            <strong className="text-foreground font-semibold">80.00% Civil Service Commission</strong>{" "}
            passing threshold, drill weak categories, and graduate items from your Mistake Vault.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
          <Link
            href="/quiz?type=sprint"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border bg-background text-foreground font-semibold text-sm hover:bg-muted transition-colors"
          >
            <Zap className="w-4 h-4 text-primary" />
            <span>10-Item Sprint</span>
          </Link>
          <Link
            href="/quiz?type=mini_mock"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors shadow-xs"
          >
            <span>Start 50-Item Mock</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Diagnostic / Subtest Attention Banner (Fitme Alert Pattern) */}
      {weakSubjects.length > 0 && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-950 space-y-2">
          <div className="flex items-center gap-2 font-bold text-sm text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Subtest Threshold Advisory ({weakSubjects.length})</span>
          </div>
          <p className="text-xs text-amber-800">
            You have {weakSubjects.length} subtest{weakSubjects.length > 1 ? "s" : ""} currently scoring below the 80.0% CSC benchmark. Focus your next 10-item sprint on these areas to stabilize your overall rating.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {weakSubjects.map((sub) => (
              <Link
                key={sub.id}
                href={`/quiz?type=sprint&subject=${sub.id}`}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-card border text-xs font-medium text-foreground shadow-2xs hover:border-primary/40 transition-colors"
              >
                <Target className="w-3 h-3 text-amber-600" />
                <span className="font-semibold">{sub.name}</span>
                <span className="text-[11px] text-amber-700 font-bold ml-1">
                  {sub.accuracy.toFixed(1)}%
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 4-Column KPI Metrics Grid - Fitme Pipeline Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl border bg-card shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">CSC Readiness</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">
              {loading ? "—" : `${overall.toFixed(1)}%`}
            </span>
            <span
              className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${
                overall >= 80
                  ? "bg-emerald-500/10 text-emerald-600"
                  : totalAttempts > 0
                  ? "bg-amber-500/10 text-amber-600"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {overall >= 80 ? "Passing" : totalAttempts > 0 ? "Building" : "Baseline"}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">80.00% CSC passing standard</p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Exams Graded</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-foreground">{totalAttempts}</div>
          <p className="text-[11px] text-muted-foreground">Completed sprints & mini-mocks</p>
        </div>

        <Link
          href="/vault"
          className="p-4 rounded-xl border bg-card shadow-2xs space-y-2 hover:border-primary/40 transition-colors block"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Mistake Vault</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{activeMistakes}</span>
            {graduatedMistakes > 0 && (
              <span className="text-[11px] font-semibold text-emerald-600">
                +{graduatedMistakes} graduated
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">2x consecutive hits to graduate</p>
        </Link>

        <Link
          href="/reviewer"
          className="p-4 rounded-xl border bg-card shadow-2xs space-y-2 hover:border-primary/40 transition-colors block"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Verified Bank</span>
            <FolderArchive className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-foreground">{totalBank}</div>
          <p className="text-[11px] text-muted-foreground">Evergreen questions & flashcards</p>
        </Link>
      </div>

      {/* Main Two-Column Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Category & Subtest Progress Breakdown */}
        <div className="lg:col-span-2 p-6 rounded-2xl border bg-card shadow-2xs flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-foreground">
                  Category & Subtest Mastery
                </h2>
                <p className="text-xs text-muted-foreground">
                  Real-time accuracy per Civil Service exam category with 80.0% benchmark line.
                </p>
              </div>

              {/* Filter Pill Bar (Fitme Style) */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/60 border text-xs font-semibold self-start">
                <button
                  onClick={() => setFilter("all")}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    filter === "all"
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All ({data?.subjectStats.length ?? 5})
                </button>
                <button
                  onClick={() => setFilter("passing")}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    filter === "passing"
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Passing ≥80%
                </button>
                <button
                  onClick={() => setFilter("focus")}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    filter === "focus"
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Needs Focus
                </button>
              </div>
            </div>

            {/* Category Progress Rows */}
            <div className="divide-y border-t">
              {filteredSubjects.map((sub) => {
                const acc = sub.accuracy;
                const hasData = sub.totalAnswered > 0;
                const isPass = acc >= 80.0;
                const meta = SUBJECT_META[sub.id] || {
                  weight: "Core Subtest",
                  desc: "Standard Civil Service examination domain",
                };

                return (
                  <div key={sub.id} className="py-4 first:pt-4 last:pb-1 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-foreground">{sub.name}</h3>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-muted text-muted-foreground border">
                            {meta.weight}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">{meta.desc}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-muted-foreground hidden sm:inline">
                          {hasData ? `${sub.totalAnswered} graded` : "No attempts"}
                        </span>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                            !hasData
                              ? "bg-muted/60 text-muted-foreground border-border"
                              : isPass
                              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                              : acc >= 60
                              ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                              : "bg-rose-500/10 text-rose-600 border-rose-500/30"
                          }`}
                        >
                          {hasData ? `${acc.toFixed(1)}%` : "0.0%"}
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar + Quick Drill Action */}
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            !hasData
                              ? "bg-slate-300"
                              : isPass
                              ? "bg-emerald-500"
                              : acc >= 60
                              ? "bg-primary"
                              : "bg-amber-500"
                          }`}
                          style={{ width: `${Math.min(100, hasData ? Math.max(4, acc) : 0)}%` }}
                        />
                        {/* 80% Passing Threshold Tick */}
                        <div
                          className="absolute top-0 bottom-0 left-[80%] w-0.5 bg-foreground/40 z-10"
                          title="80.0% Official CSC Passing Benchmark"
                        />
                      </div>

                      <Link
                        href={`/quiz?type=sprint&subject=${sub.id}`}
                        className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                      >
                        <span>Drill</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Vertical marker on each bar indicates the 80.00% CSC passing threshold.</span>
            <Link href="/quiz" className="font-semibold text-primary hover:underline">
              Open Exam Studio →
            </Link>
          </div>
        </div>

        {/* Right Column: Study Modules & Active Recall Studio */}
        <div className="space-y-4">
          <div className="p-5 rounded-2xl border bg-card shadow-2xs space-y-4">
            <div>
              <h2 className="text-base font-bold tracking-tight text-foreground">
                Practice Modes
              </h2>
              <p className="text-xs text-muted-foreground">
                Tailored examination formats for daily retention without 3-hour burnout.
              </p>
            </div>

            <div className="space-y-3">
              {/* Mode 1: Quick Sprint */}
              <Link
                href="/quiz?type=sprint"
                className="group p-4 rounded-xl border bg-background hover:bg-card hover:border-primary/50 hover:shadow-sm transition-all flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                        Quickie Sprint
                      </h3>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                        10 Items
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      12.5-minute rapid drill with 67s pacing ring for quick sessions.
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
              </Link>

              {/* Mode 2: Standard Mini-Mock */}
              <Link
                href="/quiz?type=mini_mock"
                className="group p-4 rounded-xl border bg-background hover:bg-card hover:border-primary/50 hover:shadow-sm transition-all flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                        Standard Mini-Mock
                      </h3>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                        50 Items
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      60-minute proportional simulation scaled to official CSC weights.
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
              </Link>

              {/* Mode 3: Leitner Flashcard Studio */}
              <Link
                href="/flashcards"
                className="group p-4 rounded-xl border bg-background hover:bg-card hover:border-primary/50 hover:shadow-sm transition-all flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                        Flashcard Flip Studio
                      </h3>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600">
                        Leitner SRS
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      2-minute active recall cards for RA 6713, Constitution & Vocabulary.
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
              </Link>
            </div>
          </div>

          {/* Admin & Resource Ingestion Quick Card (Fitme Bottom Vault Banner Pattern) */}
          <div className="p-5 rounded-2xl border bg-card shadow-2xs space-y-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-foreground">Admin Resource Ingestion</h3>
                <p className="text-xs text-muted-foreground">
                  Upload yearly reviewer PDFs or add custom review center questions.
                </p>
              </div>
            </div>
            <Link
              href="/admin"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border text-xs font-semibold hover:bg-muted transition-colors"
            >
              <span>Open Admin Console</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
