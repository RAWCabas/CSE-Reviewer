import { getRepository } from "@/repositories";
import { BookOpen, Sparkles, ArrowRight, CheckCircle2, Layers, Scale } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ReviewerPage() {
  const repo = getRepository();
  const subjects = await repo.getSubjects();
  const lessons = await repo.getLessons();

  return (
    <div className="space-y-8">
      {/* Top Codex Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#dfdcd2] pb-5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#0d5c46] mb-1">
            Evergreen Statutory & Quantitative Reference
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141e1b]">
            Law & Syllabus Codex
          </h1>
        </div>

        <Link
          href="/flashcards"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0b1d18] hover:bg-[#14332a] text-white font-bold text-xs transition-colors self-start sm:self-auto"
        >
          <Layers className="w-3.5 h-3.5 text-amber-400" />
          <span>Launch Active Recall Decks</span>
        </Link>
      </div>

      {/* 4-Domain Syllabus Directory Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {subjects.slice(0, 4).map((sub) => (
          <div
            key={sub.id}
            className="rounded-2xl bg-white p-5 border border-[#dedad0] flex flex-col justify-between space-y-3"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#141e1b]">{sub.name}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#f4f3ee] text-[#0d5c46] border border-[#e2dfd5]">
                  {sub.weightPercentage}% Weight
                </span>
              </div>
              <p className="text-xs text-[#5c6863] leading-relaxed">{sub.description}</p>
            </div>
            <Link
              href={`/quiz?type=sprint&subject=${sub.id}`}
              className="text-xs font-extrabold text-[#0d5c46] hover:underline inline-flex items-center gap-1 pt-2 border-t border-[#f0eee8]"
            >
              <span>Practice Subtest</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ))}
      </div>

      {/* Editorial Codex Lesson Articles */}
      <div className="space-y-5">
        {lessons.map((lesson) => {
          const subject = subjects.find((s) => s.id === lesson.subjectId);

          return (
            <article
              key={lesson.id}
              className="rounded-3xl bg-white p-6 sm:p-8 border border-[#dedad0] shadow-2xs space-y-5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap border-b border-[#ece9e0] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="px-3 py-1 rounded-lg bg-[#0b1d18] text-white text-xs font-bold">
                    {subject?.name || lesson.subjectId}
                  </span>
                  <span className="text-xs text-[#5c6863] font-bold">
                    Codex Module #{lesson.order}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0d5c46] bg-[#0d5c46]/10 px-3 py-1 rounded-lg">
                  <Scale className="w-3.5 h-3.5" />
                  <span>Permanent Evergreen Standard</span>
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold text-[#141e1b] tracking-tight">
                {lesson.title}
              </h2>

              <div className="text-sm text-[#2c3834] whitespace-pre-line leading-relaxed border-l-3 border-[#0d5c46] pl-5 py-1">
                {lesson.body}
              </div>

              {lesson.cheatSheet && (
                <div className="rounded-2xl bg-[#0b1d18] text-white p-5 border border-[#1c4338] space-y-1.5">
                  <div className="text-xs font-extrabold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>High-Yield Exam Mnemonic & Cheat Sheet</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#e6f0ec] font-medium leading-relaxed">
                    {lesson.cheatSheet}
                  </p>
                </div>
              )}

              <div className="pt-2 flex items-center justify-between flex-wrap gap-2">
                <span className="text-[11px] font-semibold text-[#5c6863]">
                  Verified against Civil Service Commission Examination Syllabus
                </span>
                <Link
                  href={`/quiz?type=sprint&subject=${lesson.subjectId}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white text-xs font-bold transition-colors"
                >
                  <span>Take 10-Item Topic Drill</span>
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
