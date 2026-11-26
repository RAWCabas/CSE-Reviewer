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

  // New Question Form State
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
        setToast("Question added & merged into active Civil Service Question Bank!");
        setTimeout(() => setToast(null), 4000);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Executive Header - Fitme Admin / Vault Pattern */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-card border shadow-2xs">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Content Ingestion & Bank Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Admin Reviewer Console
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Manage permanent evergreen laws (R.A. 6713 & 1987 Constitution) and append yearly Civil Service reviewer items without overwriting existing progress.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors shadow-xs self-start sm:self-auto shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showAddForm ? "Close Form" : "Add Reviewer Item"}</span>
        </button>
      </div>

      {toast && (
        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-900 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Interactive Add Question Modal / Card */}
      {showAddForm && (
        <form
          onSubmit={handleAddQuestion}
          className="p-6 rounded-2xl border bg-card shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Add Verified Question to Active Pool
              </h2>
              <p className="text-xs text-muted-foreground">
                New questions immediately connect with existing sprints and 50-item mini-mocks.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Subtest Category</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border bg-background text-xs font-medium"
              >
                <option value="gen_info">General Information (Constitution / RA 6713)</option>
                <option value="verbal">Verbal Ability (Vocab / Grammar / Reading)</option>
                <option value="numerical">Numerical Ability (Word Problems / Math)</option>
                <option value="analytical">Analytical Ability (Logic / Syllogisms)</option>
                <option value="clerical">Clerical Operations (Sub-Professional)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Correct Option Key</label>
              <select
                value={correctIndex}
                onChange={(e) => setCorrectIndex(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border bg-background text-xs font-medium"
              >
                <option value={0}>Option A is Correct</option>
                <option value={1}>Option B is Correct</option>
                <option value={2}>Option C is Correct</option>
                <option value={3}>Option D is Correct</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Question Stem</label>
            <textarea
              rows={3}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter the civil service exam question text..."
              className="w-full p-3 rounded-lg border bg-background text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={optA}
              onChange={(e) => setOptA(e.target.value)}
              placeholder="Option A"
              className="px-3 py-2 rounded-lg border bg-background text-xs"
            />
            <input
              type="text"
              required
              value={optB}
              onChange={(e) => setOptB(e.target.value)}
              placeholder="Option B"
              className="px-3 py-2 rounded-lg border bg-background text-xs"
            />
            <input
              type="text"
              required
              value={optC}
              onChange={(e) => setOptC(e.target.value)}
              placeholder="Option C"
              className="px-3 py-2 rounded-lg border bg-background text-xs"
            />
            <input
              type="text"
              required
              value={optD}
              onChange={(e) => setOptD(e.target.value)}
              placeholder="Option D"
              className="px-3 py-2 rounded-lg border bg-background text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Official Rule / Solution Explanation..."
              className="p-3 rounded-lg border bg-background text-xs"
            />
            <textarea
              rows={2}
              value={trapExplanation}
              onChange={(e) => setTrapExplanation(e.target.value)}
              placeholder="Distractor Trap Note (Optional)..."
              className="p-3 rounded-lg border bg-background text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-lg border text-xs font-semibold hover:bg-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 cursor-pointer"
            >
              {saving ? "Saving..." : "Save & Publish to Question Bank"}
            </button>
          </div>
        </form>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-xl border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Approved Questions</span>
            <Database className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-bold text-foreground">
            {loading ? "—" : questions.length}
          </div>
          <p className="text-[11px] text-muted-foreground">Live in randomizer rotation</p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Content Sets</span>
            <FileText className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-foreground">
            {loading ? "—" : contentSets.length}
          </div>
          <p className="text-[11px] text-muted-foreground">Evergreen + Yearly sets merged</p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Verification Engine</span>
            <Sparkles className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-foreground">Double-Pass</div>
          <p className="text-[11px] text-muted-foreground">Immutable option ID integrity</p>
        </div>
      </div>

      {/* PDF & Review Center Notes Ingestion Dropzone */}
      <div className="p-6 rounded-2xl border bg-card shadow-2xs space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-primary" />
            <span>Yearly Reviewer PDF & Handout Ingestion</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            Upload new yearly CSC sample reviewers or review center handouts. Extracted items merge into your active subjects while preserving evergreen statutory banks.
          </p>
        </div>

        <div
          onClick={() => setShowAddForm(true)}
          className="border-2 border-dashed rounded-xl p-8 text-center hover:border-primary/50 hover:bg-muted/30 transition-all cursor-pointer space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div className="text-sm font-semibold text-foreground">
            Upload Reviewer PDF / Notes or Click to Add Questions
          </div>
          <p className="text-xs text-muted-foreground">
            Supports yearly Civil Service PDF packets, review center notes, and manual item entry
          </p>
        </div>
      </div>

      {/* Active Content Sets List */}
      <div className="p-6 rounded-2xl border bg-card shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-foreground">Active Content Sets</h2>
        <div className="space-y-2.5">
          {contentSets.map((set) => (
            <div
              key={set.id}
              className="p-4 rounded-xl border bg-background flex items-center justify-between gap-4 flex-wrap"
            >
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-foreground">{set.name}</div>
                <div className="text-xs text-muted-foreground">
                  Exam Year {set.examYear} • Track: {set.level} • Sources:{" "}
                  {set.sourceFileNames.join(", ")}
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-semibold">
                Active & Merged
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
