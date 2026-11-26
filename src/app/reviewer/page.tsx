import { getRepository } from "@/repositories";
import { BookOpen, Sparkles, FileText, ChevronRight } from "lucide-react";
import Link from "next/link";

export default async function ReviewerPage() {
  const repo = getRepository();
  const subjects = await repo.getSubjects();
  const lessons = await repo.getLessons();

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          <BookOpen className="w-3.5 h-3.5" /> High-Yield Syllabus Notes
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-1">
          Civil Service Reviewer & Cheat Sheets
        </h1>
        <p className="text-xs text-slate-500">
          Structured by Subject and Topic. Includes legal articles, grammar roots, and mnemonic cheat sheets.
        </p>
      </div>

      {/* Lessons List */}
      <div className="space-y-6">
        {lessons.map((lesson) => {
          const subject = subjects.find((s) => s.id === lesson.subjectId);

          return (
            <article
              key={lesson.id}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="uppercase text-[10px] tracking-wider bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded">
                  {subject?.name || lesson.subjectId}
                </span>
                <span className="text-slate-400">Lesson #{lesson.order}</span>
              </div>

              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                {lesson.title}
              </h2>

              <div className="text-sm font-normal text-slate-700 whitespace-pre-line leading-relaxed space-y-3">
                {lesson.body}
              </div>

              {/* Cheat Sheet Box */}
              {lesson.cheatSheet && (
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-xs space-y-1">
                  <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Mnemonic Cheat Sheet:
                  </div>
                  <p className="text-emerald-800 font-medium">{lesson.cheatSheet}</p>
                </div>
              )}

              {/* Bottom Quick Quiz Action */}
              <div className="pt-2 flex justify-end">
                <Link
                  href="/quiz?type=sprint"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg"
                >
                  Practice Topic Quiz <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
