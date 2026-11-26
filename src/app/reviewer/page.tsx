import { getRepository } from "@/repositories";
import { BookOpen, Sparkles, ArrowRight, CheckCircle2, Layers } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ReviewerPage() {
  const repo = getRepository();
  const subjects = await repo.getSubjects();
  const lessons = await repo.getLessons();

  return (
    <div className="space-y-6">
      {/* Executive Header - Fitme Pattern */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-card border shadow-2xs">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Evergreen Reference Vault</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Syllabus Reviewer & Cheat Sheets
          </h1>
          <p className="text-sm text-muted-foreground">
            Permanent statutory guidelines (R.A. 6713, 1987 Constitution), verbal roots, and quantitative formulas.
          </p>
        </div>

        <Link
          href="/flashcards"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors shadow-xs self-start sm:self-auto shrink-0"
        >
          <Layers className="w-4 h-4" />
          <span>Drill Flashcards</span>
        </Link>
      </div>

      {/* Subject Domain Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {subjects.slice(0, 4).map((sub) => (
          <div key={sub.id} className="p-4 rounded-xl border bg-card shadow-2xs flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">{sub.name}</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                  {sub.weightPercentage}% Weight
                </span>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2">{sub.description}</p>
            </div>
            <Link
              href={`/quiz?type=sprint&subject=${sub.id}`}
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
            >
              <span>Take Subtest Sprint</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        ))}
      </div>

      {/* Structured Lesson Modules */}
      <div className="space-y-4">
        {lessons.map((lesson) => {
          const subject = subjects.find((s) => s.id === lesson.subjectId);

          return (
            <article
              key={lesson.id}
              className="p-6 rounded-2xl border bg-card shadow-2xs space-y-4"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-semibold">
                    {subject?.name || lesson.subjectId}
                  </span>
                  <span className="text-xs text-muted-foreground font-medium">
                    Module #{lesson.order}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Evergreen Core Standard</span>
                </span>
              </div>

              <h2 className="text-xl font-bold text-foreground tracking-tight">
                {lesson.title}
              </h2>

              <div className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed border-l-2 border-primary/30 pl-4">
                {lesson.body}
              </div>

              {lesson.cheatSheet && (
                <div className="p-4 rounded-xl bg-muted/50 border space-y-1.5">
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    <span>Executive Mnemonic & Quick Summary</span>
                  </div>
                  <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                    {lesson.cheatSheet}
                  </p>
                </div>
              )}

              <div className="pt-3 border-t flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">
                  Aligned with official Civil Service Commission syllabus
                </span>
                <Link
                  href={`/quiz?type=sprint&subject=${lesson.subjectId}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-xs font-semibold transition-colors"
                >
                  <span>Drill Related Items</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
