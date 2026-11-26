import { getRepository } from "@/repositories";
import Link from "next/link";
import {
  FolderArchive,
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
      {/* Executive Header - Fitme Vault Style */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-card border shadow-2xs">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <FolderArchive className="w-3.5 h-3.5" />
            <span>Automated Error Recovery Pipeline</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Mistake Vault
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Every missed exam item is automatically captured here. Items graduate out of your active vault after{" "}
            <strong className="text-foreground font-semibold">2 consecutive correct responses</strong>.
          </p>
        </div>

        {activeMistakes.length > 0 ? (
          <Link
            href="/quiz?type=mistake_review"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors shadow-xs self-start sm:self-auto shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Drill Active Vault ({activeMistakes.length})</span>
          </Link>
        ) : (
          <Link
            href="/quiz?type=sprint"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors shadow-xs self-start sm:self-auto shrink-0"
          >
            <span>Start 10-Item Sprint</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Vault Status KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-xl border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Active in Vault</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-foreground">{activeMistakes.length}</div>
          <p className="text-[11px] text-muted-foreground">Awaiting 2x consecutive recovery</p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Graduated Items</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-foreground">{graduatedMistakes.length}</div>
          <p className="text-[11px] text-muted-foreground">Verified mastery achieved</p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Graduation Rule</span>
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-bold text-foreground">2 Hits</div>
          <p className="text-[11px] text-muted-foreground">Consecutive correct threshold</p>
        </div>
      </div>

      {/* Active Mistake Items List */}
      {detailedActiveMistakes.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border bg-card space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-base text-foreground">Zero Active Mistakes in Vault</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              You have no pending error items. Take a 10-item Quickie Sprint or 50-item Mini-Mock to test new subtest topics.
            </p>
          </div>
          <Link
            href="/quiz?type=sprint"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors shadow-2xs"
          >
            <span>Launch Quickie Sprint</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-3.5">
          {detailedActiveMistakes.map(({ entry, question }) => {
            if (!question) return null;

            return (
              <div
                key={entry.id}
                className="p-5 rounded-2xl border bg-card shadow-2xs space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-semibold uppercase text-[11px]">
                    {question.subjectId}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-600 font-semibold">
                      Missed {entry.failureCount}x
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md border bg-muted text-foreground font-semibold">
                      Recovery: {entry.consecutiveCorrect} / 2
                    </span>
                  </div>
                </div>

                <div className="text-sm font-medium text-foreground leading-relaxed whitespace-pre-line">
                  {question.text}
                </div>

                <div className="p-3.5 rounded-xl bg-muted/50 border text-xs space-y-1">
                  <div className="font-semibold text-foreground">Verified Solution & Rule</div>
                  <p className="text-muted-foreground leading-relaxed">{question.explanation}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
