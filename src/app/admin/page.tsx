"use client";

import { useEffect, useState } from "react";
import {
  SlidersHorizontal,
  UploadCloud,
  CheckCircle2,
  Plus,
  Database,
  FileText,
  Sparkles,
} from "lucide-react";
import { Question, ContentSet } from "@/lib/schemas/content";

export default function AdminPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [contentSets, setContentSets] = useState<ContentSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  const [subjectId, setSubjectId] = useState("gen_info");
  const [text, setText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState("");
  const [trapExplanation, setTrapExplanation] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/questions")
      .then((res) => res.json())
      .then((data) => {
        setQuestions(data.questions || []);
        setContentSets(data.contentSets || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim()) return;

    setSaving(true);
    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          text,
          options: [optA, optB, optC, optD],
          correctIndex,
          explanation,
          trapExplanation,
        }),
      });
      if (res.ok) {
        const added: Question = await res.json();
        setQuestions((prev) => [added, ...prev]);
        setText("");
        setOptA("");
        setOptB("");
        setOptC("");
        setOptD("");
        setExplanation("");
        setTrapExplanation("");
        setShowAddForm(false);
        setToast("Item verified and merged into the active Civil Service Question Bank!");
        setTimeout(() => setToast(null), 4000);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#dfdcd2] pb-5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#0d5c46] mb-1">
            Yearly Reviewer Ingestion • Perpetual Statutory Bank
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141e1b]">
            Resource Curator & Admin Console
          </h1>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white font-bold text-xs transition-colors shadow-xs self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showAddForm ? "Close Editor" : "Add Reviewer Question"}</span>
        </button>
      </div>

      {toast && (
        <div className="p-4 rounded-2xl border border-emerald-600/30 bg-emerald-500/10 text-emerald-950 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#0d5c46] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Manual Question Builder Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddQuestion}
          className="rounded-3xl border border-[#dedad0] bg-white p-6 sm:p-8 shadow-sm space-y-4"
        >
          <div className="border-b border-[#ece9e0] pb-3">
            <h2 className="text-base font-extrabold text-[#141e1b]">
              Append Verified Question to Active Pool
            </h2>
            <p className="text-xs text-[#5c6863]">
              Newly added items connect directly with your existing Evergreen Bank in 10-item sprints and 50-item mocks.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#141e1b]">Subtest Domain</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-xs font-semibold"
              >
                <option value="gen_info">General Information (Constitution / RA 6713)</option>
                <option value="verbal">Verbal Ability (Vocab / Grammar / Reading)</option>
                <option value="numerical">Numerical Ability (Word Problems / Math)</option>
                <option value="analytical">Analytical Ability (Logic / Syllogisms)</option>
                <option value="clerical">Clerical Operations (Sub-Professional)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#141e1b]">Verified Answer Key</label>
              <select
                value={correctIndex}
                onChange={(e) => setCorrectIndex(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-xs font-semibold"
              >
                <option value={0}>Option A is Correct</option>
                <option value={1}>Option B is Correct</option>
                <option value={2}>Option C is Correct</option>
                <option value={3}>Option D is Correct</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#141e1b]">Question Stem</label>
            <textarea
              rows={3}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or type the Civil Service Exam question stem..."
              className="w-full p-3.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={optA}
              onChange={(e) => setOptA(e.target.value)}
              placeholder="Choice A"
              className="px-3.5 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-xs"
            />
            <input
              type="text"
              required
              value={optB}
              onChange={(e) => setOptB(e.target.value)}
              placeholder="Choice B"
              className="px-3.5 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-xs"
            />
            <input
              type="text"
              required
              value={optC}
              onChange={(e) => setOptC(e.target.value)}
              placeholder="Choice C"
              className="px-3.5 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-xs"
            />
            <input
              type="text"
              required
              value={optD}
              onChange={(e) => setOptD(e.target.value)}
              placeholder="Choice D"
              className="px-3.5 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Official Rule / Solution Explanation..."
              className="p-3.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-xs"
            />
            <textarea
              rows={2}
              value={trapExplanation}
              onChange={(e) => setTrapExplanation(e.target.value)}
              placeholder="Distractor Trap Warning (Optional)..."
              className="p-3.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl border border-[#d5d1c5] text-xs font-bold hover:bg-[#f4f3ee] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#0d5c46] text-white text-xs font-bold hover:bg-[#094736] cursor-pointer"
            >
              {saving ? "Publishing..." : "Publish to Question Bank"}
            </button>
          </div>
        </form>
      )}

      {/* Bank Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#dedad0] bg-white p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d5c46]">
              Verified Question Pool
            </span>
            <Database className="w-4 h-4 text-[#0d5c46]" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">
            {loading ? "—" : questions.length}
          </div>
          <p className="text-[11px] text-[#5c6863]">Active in randomizer rotation</p>
        </div>

        <div className="rounded-2xl border border-[#dedad0] bg-white p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Active Content Sets
            </span>
            <FileText className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">
            {loading ? "—" : contentSets.length}
          </div>
          <p className="text-[11px] text-[#5c6863]">Evergreen + Yearly sets linked</p>
        </div>

        <div className="rounded-2xl border border-[#dedad0] bg-white p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
              Answer Integrity
            </span>
            <Sparkles className="w-4 h-4 text-teal-700" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">ID-Locked</div>
          <p className="text-[11px] text-[#5c6863]">Shuffling never breaks answer key</p>
        </div>
      </div>

      {/* PDF & Review Center Notes Dropzone */}
      <div className="rounded-3xl border border-[#dedad0] bg-white p-6 sm:p-8 space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-[#141e1b]">
            Yearly CSC Reviewer PDF & Handout Ingestion
          </h2>
          <p className="text-xs text-[#5c6863]">
            Upload yearly Civil Service sample reviewers or review center notes. Extracted items connect directly with your existing Evergreen Statutory Bank.
          </p>
        </div>

        <div
          onClick={() => setShowAddForm(true)}
          className="border-2 border-dashed border-[#d5d1c5] hover:border-[#0d5c46] rounded-2xl p-8 text-center bg-[#faf9f5] transition-all cursor-pointer space-y-2"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#0d5c46]/10 text-[#0d5c46] mx-auto flex items-center justify-center">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div className="text-sm font-extrabold text-[#141e1b]">
            Drop Reviewer PDF / Handout or Click to Add Questions
          </div>
          <p className="text-xs text-[#5c6863]">
            Merges new items into Verbal, Numerical, Analytical, Clerical, and General Information pools
          </p>
        </div>
      </div>

      {/* Content Sets List */}
      <div className="rounded-3xl border border-[#dedad0] bg-white p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#141e1b]">Connected Content Sets</h2>
        <div className="space-y-3">
          {contentSets.map((set) => (
            <div
              key={set.id}
              className="p-4 rounded-2xl border border-[#e5e2d9] bg-[#faf9f5] flex items-center justify-between gap-4 flex-wrap"
            >
              <div>
                <div className="text-sm font-extrabold text-[#141e1b]">{set.name}</div>
                <div className="text-xs text-[#5c6863] mt-0.5">
                  Year {set.examYear} • Track: {set.level} • Sources:{" "}
                  {set.sourceFileNames.join(", ")}
                </div>
              </div>
              <span className="px-3 py-1 rounded-xl bg-[#0d5c46]/10 text-[#0d5c46] text-xs font-extrabold">
                Connected & Live
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
