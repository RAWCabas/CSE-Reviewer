import { getRepository } from "@/repositories";
import Link from "next/link";
import {
  ShieldAlert,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function MistakeVaultPage() {
  const repo = getRepository();
  const mistakeEntries = await repo.getMistakeVault("user_default");
  const activeMistakes = mistakeEntries.filter((m) => m.status === "active");
  const graduatedMistakes = mistakeEntries.filter((m) => m.status === "graduated");

  const detailedActiveMistakes = await Promise.all(
    activeMistakes.map(async (m) => {
      const q = await repo.getQuestionById(m.questionId);
      return { entry: m, question: q };
    })
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#dfdcd2] pb-5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-rose-800 mb-1">
            Automated Error Capture • 2-Strike Graduation Protocol
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141e1b]">
            Examinee Mistake Vault
          </h1>
        </div>

        {activeMistakes.length > 0 ? (
          <Link
            href="/quiz?type=mistake_review"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white font-bold text-xs transition-colors shadow-xs self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Drill Active Vault ({activeMistakes.length})</span>
          </Link>
        ) : (
          <Link
            href="/quiz?type=sprint"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b1d18] text-white font-bold text-xs transition-colors self-start sm:self-auto"
          >
            <span>Start 10-Item Sprint</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* 3-Column Telemetry */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#dedad0] bg-white p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800">
              Active Error Queue
            </span>
            <AlertTriangle className="w-4 h-4 text-rose-700" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">{activeMistakes.length}</div>
          <p className="text-[11px] text-[#5c6863]">Requires 2x consecutive correct hits</p>
        </div>

        <div className="rounded-2xl border border-[#dedad0] bg-white p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d5c46]">
              Graduated Items
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#0d5c46]" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">{graduatedMistakes.length}</div>
          <p className="text-[11px] text-[#5c6863]">Mastered and cleared from vault</p>
        </div>

        <div className="rounded-2xl border border-[#dedad0] bg-white p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Graduation Criterion
            </span>
            <Sparkles className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">2 Strikes</div>
          <p className="text-[11px] text-[#5c6863]">Consecutive correct responses</p>
        </div>
      </div>

      {/* Active Mistake Items */}
      {detailedActiveMistakes.length === 0 ? (
        <div className="rounded-3xl border border-[#dedad0] bg-white p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#0d5c46]/10 text-[#0d5c46] mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-extrabold text-base text-[#141e1b]">
              Your Mistake Vault is Clean
            </h3>
            <p className="text-xs text-[#5c6863] max-w-sm mx-auto">
              Every missed question from your 10-item sprints and 50-item mocks will be logged here automatically for targeted remediation.
            </p>
          </div>
          <Link
            href="/quiz?type=sprint"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0d5c46] text-white text-xs font-bold"
          >
            <span>Launch 10-Item Quickie Sprint</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {detailedActiveMistakes.map(({ entry, question }) => {
            if (!question) return null;

            return (
              <div
                key={entry.id}
                className="rounded-3xl border border-[#dedad0] bg-white p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                  <span className="px-3 py-1 rounded-lg bg-[#0b1d18] text-white font-bold uppercase text-[11px]">
                    {question.subjectId}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-800 font-bold">
                      Missed {entry.failureCount}x
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#f4f3ee] border border-[#e2dfd5] text-[#141e1b] font-bold">
                      Graduation Progress: {entry.consecutiveCorrect} / 2
                    </span>
                  </div>
                </div>

                <div className="text-sm sm:text-base font-bold text-[#141e1b] leading-relaxed whitespace-pre-line">
                  {question.text}
                </div>

                <div className="p-4 rounded-2xl bg-[#f4f3ee] border border-[#e2dfd5] text-xs space-y-1">
                  <div className="font-extrabold text-[#0d5c46]">
                    Official Rule & Verified Explanation
                  </div>
                  <p className="text-[#1c2824] leading-relaxed">{question.explanation}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
