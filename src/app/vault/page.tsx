import { getRepository } from "@/repositories";
import Link from "next/link";
import { ShieldAlert, RotateCcw, CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";

export default async function MistakeVaultPage() {
  const repo = getRepository();
  const mistakeEntries = await repo.getMistakeVault("user_default");
  const activeMistakes = mistakeEntries.filter((m) => m.status === "active");
  const graduatedMistakes = mistakeEntries.filter((m) => m.status === "graduated");

  // Fetch full question details for active mistakes
  const detailedActiveMistakes = await Promise.all(
    activeMistakes.map(async (m) => {
      const q = await repo.getQuestionById(m.questionId);
      return { entry: m, question: q };
    })
  );

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-rose-900 to-slate-900 rounded-2xl p-6 text-white shadow-md space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300 bg-rose-500/20 px-3 py-1 rounded-full border border-rose-400/30">
          <ShieldAlert className="w-3.5 h-3.5" /> Automated Error Notebook
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Mistake Vault</h1>
        <p className="text-xs text-rose-100 max-w-xl">
          Questions you miss in any quiz automatically enter this vault. To graduate a question out of the vault, you must answer it correctly{" "}
          <span className="font-bold underline decoration-amber-400">2 consecutive times</span>.
        </p>

        {/* Quick Summary Pill */}
        <div className="pt-2 flex items-center gap-4 text-xs font-semibold">
          <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/15">
            Active in Vault: <span className="font-bold text-rose-300">{activeMistakes.length}</span>
          </div>
          <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/15">
            Graduated (Fixed): <span className="font-bold text-emerald-300">{graduatedMistakes.length}</span>
          </div>
        </div>
      </div>

      {/* Action to drill mistake vault */}
      {activeMistakes.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl flex items-center justify-between gap-4">
          <div className="text-xs text-rose-900">
            <span className="font-bold">Ready to repair errors?</span> Take an untimed practice quiz containing your currently active mistake questions.
          </div>
          <Link
            href="/quiz?type=mistake_review"
            className="shrink-0 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Drill Vault Items
          </Link>
        </div>
      )}

      {/* List of Active Mistakes */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-500" /> Active Error Items ({activeMistakes.length})
        </h2>

        {detailedActiveMistakes.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h3 className="font-bold text-slate-800 text-base">Your Mistake Vault is Empty!</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Any question you miss during quizzes will be captured here so you can review and graduate it.
            </p>
            <Link
              href="/quiz?type=sprint"
              className="mt-3 inline-block bg-blue-600 text-white font-bold text-xs px-4 py-2 rounded-lg"
            >
              Start a Quickie Sprint
            </Link>
          </div>
        ) : (
          detailedActiveMistakes.map(({ entry, question }) => {
            if (!question) return null;

            return (
              <div
                key={entry.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="uppercase text-[10px] tracking-wider bg-rose-50 text-rose-700 px-2 py-0.5 rounded font-bold">
                    {question.subjectId}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-rose-600">Failed {entry.failureCount}x</span>
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      Graduation Progress: {entry.consecutiveCorrect}/2
                    </span>
                  </div>
                </div>

                <div className="text-sm font-semibold text-slate-900 leading-relaxed whitespace-pre-line">
                  {question.text}
                </div>

                {/* Explanation */}
                <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs space-y-1">
                  <div className="font-bold text-slate-800">Correct Answer Reference:</div>
                  <p className="text-slate-600 leading-relaxed">{question.explanation}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
