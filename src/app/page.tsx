"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Zap,
  Layers,
  ShieldAlert,
  Award,
  ArrowRight,
  TrendingUp,
  Clock,
  Sparkles,
  BookOpen,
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
        console.error("Failed to load dashboard stats:", err);
        setLoading(false);
      });
  }, []);

  const overall = data?.overallAccuracy || 0;
  const isPassing = overall >= 80.0;

  return (
    <div className="space-y-6">
      {/* Hero Benchmark Readiness Card */}
      <div className="bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 w-64 h-64 bg-blue-500/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider bg-blue-500/30 text-blue-100 px-3 py-1 rounded-full border border-blue-400/30">
                <Sparkles className="w-3.5 h-3.5" /> Projected Civil Service Exam Readiness
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight">
                {loading ? "Calculating..." : isPassing ? "On Track to Pass! 🎉" : "Building Exam Stamina 🎯"}
              </h1>
              <p className="text-blue-100 text-sm mt-1 max-w-xl">
                Civil Service Commission (CSC) requires a strict{" "}
                <span className="font-bold underline decoration-amber-400 decoration-2">80.00% benchmark</span>{" "}
                across all subjects. Daily short sprints help maintain high active recall.
              </p>
            </div>

            {/* Score Ring / Gauge */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 text-center min-w-[140px]">
              <div className="text-3xl sm:text-4xl font-black tracking-tight">
                {overall.toFixed(1)}%
              </div>
              <div className="text-[11px] font-semibold text-blue-200 uppercase mt-0.5">
                Target: 80.0% Pass
              </div>
              <div
                className={`mt-2 text-xs font-bold py-0.5 px-2.5 rounded-full inline-block ${
                  isPassing ? "bg-emerald-500 text-white" : "bg-amber-400 text-slate-900"
                }`}
              >
                {isPassing ? "✓ Above Threshold" : "Needs Review"}
              </div>
            </div>
          </div>

          {/* Quick Progress Bar Against 80% Benchmark */}
          <div className="mt-5 space-y-1.5">
            <div className="flex justify-between text-xs text-blue-200 font-medium">
              <span>Overall Accuracy</span>
              <span>80.0% Passing Threshold</span>
            </div>
            <div className="relative w-full h-3 bg-blue-950/60 rounded-full overflow-hidden p-0.5 border border-white/20">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  isPassing ? "bg-emerald-400" : "bg-gradient-to-r from-amber-400 to-emerald-400"
                }`}
                style={{ width: `${Math.min(100, overall)}%` }}
              />
              {/* 80% Benchmark Pin */}
              <div className="absolute top-0 bottom-0 left-[80%] w-0.5 bg-white shadow-xs z-20" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Launch Action Cards (Tiered Practice) */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-500" /> Start Practicing
        </h2>
        <p className="text-xs text-slate-500 mb-3">
          Select a bite-sized format that fits your current time budget:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 10-Item Quickie Sprint */}
          <Link
            href="/quiz?type=sprint"
            className="group bg-white p-4 rounded-xl border border-slate-200 hover:border-amber-400 hover:shadow-md transition-all relative overflow-hidden"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold mb-3 group-hover:scale-105 transition-transform">
              <Zap className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-amber-600 uppercase tracking-wide">
                10 Items • 12 Mins
              </span>
              <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded">
                Commute Mode
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-1">Quickie Sprint</h3>
            <p className="text-xs text-slate-500 mt-1">
              Rapid multi-subject quiz ideal for lunch breaks and jeepney rides.
            </p>
            <div className="mt-3 text-xs font-semibold text-amber-600 flex items-center gap-1 group-hover:gap-1.5 transition-all">
              Launch Sprint <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>

          {/* 50-Item Mini-Mock */}
          <Link
            href="/quiz?type=mini_mock"
            className="group bg-white p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:shadow-md transition-all relative overflow-hidden"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold mb-3 group-hover:scale-105 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-blue-600 uppercase tracking-wide">
                50 Items • 60 Mins
              </span>
              <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded">
                Core Daily
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-1">Standard Mini-Mock</h3>
            <p className="text-xs text-slate-500 mt-1">
              Scaled to CSC subject proportions (Verbal, Numerical, Logic, Laws).
            </p>
            <div className="mt-3 text-xs font-semibold text-blue-600 flex items-center gap-1 group-hover:gap-1.5 transition-all">
              Start Exam <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>

          {/* 2-Minute Flashcard Drill */}
          <Link
            href="/flashcards"
            className="group bg-white p-4 rounded-xl border border-slate-200 hover:border-indigo-500 hover:shadow-md transition-all relative overflow-hidden"
          >
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold mb-3 group-hover:scale-105 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-indigo-600 uppercase tracking-wide">
                Active Recall • 2 Mins
              </span>
              <span className="text-[10px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded">
                Memorize
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-1">Flashcard Drills</h3>
            <p className="text-xs text-slate-500 mt-1">
              Quick flip cards for RA 6713, Constitution articles, and Vocabulary.
            </p>
            <div className="mt-3 text-xs font-semibold text-indigo-600 flex items-center gap-1 group-hover:gap-1.5 transition-all">
              Practice Cards <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>

          {/* Mistake Vault */}
          <Link
            href="/vault"
            className="group bg-white p-4 rounded-xl border border-slate-200 hover:border-rose-500 hover:shadow-md transition-all relative overflow-hidden"
          >
            <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold mb-3 group-hover:scale-105 transition-transform">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-rose-600 uppercase tracking-wide">
                Target Errors
              </span>
              <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-1.5 py-0.5 rounded">
                {data?.activeMistakes || 0} In Vault
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-1">Mistake Vault</h3>
            <p className="text-xs text-slate-500 mt-1">
              Automatically captures missed questions; graduates after 2 correct hits.
            </p>
            <div className="mt-3 text-xs font-semibold text-rose-600 flex items-center gap-1 group-hover:gap-1.5 transition-all">
              Review Errors <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>
        </div>
      </div>

      {/* Category Progress Bars (The Requested Feature) */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" /> Category & Subtest Progress Bars
            </h2>
            <p className="text-xs text-slate-500">
              Each subtest is measured against the Civil Service Commission 80.0% passing benchmark.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-400 hidden sm:inline">
            Updated in real-time
          </span>
        </div>

        <div className="space-y-4">
          {data?.subjectStats.map((sub) => {
            const acc = sub.accuracy;
            const hasData = sub.totalAnswered > 0;
            const isSubPass = acc >= 80.0;

            return (
              <div key={sub.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-800">{sub.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">
                      {hasData ? `${sub.totalAnswered} items taken` : "Not attempted yet"}
                    </span>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                        !hasData
                          ? "bg-slate-100 text-slate-500"
                          : isSubPass
                          ? "bg-emerald-100 text-emerald-800"
                          : acc >= 60
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {hasData ? `${acc.toFixed(1)}%` : "0.0%"}
                    </span>
                  </div>
                </div>

                {/* Visual Progress Bar with 80% line */}
                <div className="relative w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      !hasData
                        ? "bg-slate-200"
                        : isSubPass
                        ? "bg-emerald-500"
                        : acc >= 60
                        ? "bg-amber-500"
                        : "bg-rose-500"
                    }`}
                    style={{ width: `${Math.min(100, acc)}%` }}
                  />
                  {/* Benchmark 80% Line indicator */}
                  <div
                    className="absolute top-0 bottom-0 left-[80%] w-0.5 bg-slate-400 z-10"
                    title="80% Passing Benchmark"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
