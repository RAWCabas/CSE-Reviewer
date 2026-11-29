import { cseDataService } from "@/services/data-service";
import { getVerifiedSession } from "@/lib/auth/jwt";
import Link from "next/link";
import {
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function MistakeVaultPage() {
  const session = await getVerifiedSession();
  const userId = session ? session.userId : "user_default";
  const {
    activeMistakes,
    graduatedMistakes,
    detailedActiveMistakes,
  } = await cseDataService.getLearnerVaultDetails(userId);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#dfdcd2] pb-5">
        <div>
          <div className="text-xs font-bold text-rose-800 mb-1">
            Questions you got wrong
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141e1b]">
            Mistake Vault
          </h1>
        </div>

        {activeMistakes.length > 0 ? (
          <Link
            href="/quiz"
            className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white font-bold text-xs transition-colors shadow-xs self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Fix your mistakes ({activeMistakes.length})</span>
          </Link>
        ) : (
          <Link
            href="/quiz"
            className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b1d18] text-white font-bold text-xs transition-colors self-start sm:self-auto"
          >
            <span>Quick practice (10 questions)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* 3-Column Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#dedad0] bg-white p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-800">
              Questions to practice
            </span>
            <AlertTriangle className="w-4 h-4 text-rose-700" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">
            {activeMistakes.length}
          </div>
          <p className="text-xs text-[#5c6863]">
            Get each question right 2 times in a row to clear it
          </p>
        </div>

        <div className="rounded-2xl border border-[#dedad0] bg-white p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0d5c46]">
              Cleared questions
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#0d5c46]" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">
            {graduatedMistakes.length}
          </div>
          <p className="text-xs text-[#5c6863]">
            Answered right twice and removed from your vault
          </p>
        </div>

        <div className="rounded-2xl border border-[#dedad0] bg-white p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800">
              How to clear a question
            </span>
            <Sparkles className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">2 in a row</div>
          <p className="text-xs text-[#5c6863]">
            Answer it right twice in Vault Recovery
          </p>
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
              Nothing in your Mistake Vault right now
            </h3>
            <p className="text-xs text-[#5c6863] max-w-sm mx-auto">
              Questions you miss in a practice exam will show up here automatically so you can practice them again.
            </p>
          </div>
          <Link
            href="/quiz"
            className="inline-flex min-h-[44px] items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0d5c46] text-white text-xs font-bold"
          >
            <span>Quick practice (10 questions)</span>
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
                      Right answers in a row: {entry.consecutiveCorrect} / 2
                    </span>
                  </div>
                </div>

                <div className="text-sm sm:text-base font-bold text-[#141e1b] leading-relaxed whitespace-pre-line">
                  {question.text}
                </div>

                <div className="p-4 rounded-2xl bg-[#f4f3ee] border border-[#e2dfd5] text-xs space-y-1">
                  <div className="font-extrabold text-[#0d5c46]">
                    Why this is the right answer
                  </div>
                  <p className="text-[#1c2824] leading-relaxed">
                    {question.explanation}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
