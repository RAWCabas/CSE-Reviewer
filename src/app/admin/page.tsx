"use client";

import { useEffect, useState, useRef } from "react";
import {
  UploadCloud,
  FileText,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Check,
  X,
} from "lucide-react";
import {
  Category,
  CseResource,
  CseChunk,
  CseQuestion,
} from "@/lib/schemas/schema";

type AdminTab = "files" | "pool" | "checking" | "usage";

interface EnrichedResource extends CseResource {
  statusWord: "Uploaded" | "Reading" | "Ready" | "Problem";
  chunkCount: number;
  chunks: CseChunk[];
}

interface PoolBucket {
  category: Category;
  topic: string;
  liveCount: number;
  heldCount: number;
}

interface UsageSummary {
  month: string;
  questionsCreated: number;
  cardsCreated: number;
  jobsRun: number;
  estimatedCostNote: string;
}

const CATEGORY_LABELS: Record<Category, string> = {
  verbal: "Verbal",
  analytical: "Analytical",
  numerical: "Numerical",
  general_info: "General Information",
  clerical: "Clerical",
};

export default function AdminConsolePage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("files");
  const [files, setFiles] = useState<EnrichedResource[]>([]);
  const [pool, setPool] = useState<PoolBucket[]>([]);
  const [needsChecking, setNeedsChecking] = useState<CseQuestion[]>([]);
  const [usage, setUsage] = useState<UsageSummary | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("auto");
  const [uploading, setUploading] = useState(false);
  const [expandedFileId, setExpandedFileId] = useState<string | null>(null);

  // Question generation request counts per pool row
  const [requestCounts, setRequestCounts] = useState<Record<string, number>>({});

  // Editing held question state
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editStem, setEditStem] = useState("");
  const [editExplanation, setEditExplanation] = useState("");

  async function loadOverview() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/files");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load Admin Console data.");
        setLoading(false);
        return;
      }
      setFiles(data.files || []);
      setPool(data.questionPool || []);
      setNeedsChecking(data.needsChecking || []);
      setUsage(data.usage || null);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  async function handleFileSelected(file: File) {
    setError(null);
    setNotice(null);

    if (!/\.(pdf|txt|md|docx)$/i.test(file.name)) {
      setError("Only .pdf, .txt, .md, and .docx files are accepted.");
      return;
    }

    setUploading(true);
    try {
      const arrayBuf = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Content = btoa(binary);

      const res = await fetch("/api/admin/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: file.name.replace(/\.[^.]+$/, ""),
          fileName: file.name,
          category: selectedCategory === "auto" ? null : selectedCategory,
          content: base64Content,
          isBase64: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not upload that file.");
        return;
      }

      setNotice(
        data.resource?.status === "ready"
          ? `Uploaded "${file.name}" and split it into ${data.chunks?.length || 0} study chunks.`
          : `Uploaded "${file.name}", but there was a problem reading it.`
      );
      await loadOverview();
    } catch {
      setError("Could not upload the file. Please try again.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRetryFile(resourceId: string) {
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/files/${resourceId}`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not read that file.");
        return;
      }
      await loadOverview();
    } catch {
      setError("Could not reach the server. Please try again.");
    }
  }

  async function handleRemoveFile(resourceId: string, fileName: string) {
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/files/${resourceId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not remove that file.");
        return;
      }
      setNotice(
        `Removed "${fileName}" and retired all questions and study cards made from it.`
      );
      await loadOverview();
    } catch {
      setError("Could not reach the server. Please try again.");
    }
  }

  async function handleUpdateChunkTag(
    resourceId: string,
    chunkIndex: number,
    category: Category,
    topic: string
  ) {
    try {
      const res = await fetch("/api/admin/chunks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceId, chunkIndex, category, topic }),
      });
      if (res.ok) {
        setNotice(`Saved updated tags for chunk #${chunkIndex + 1}.`);
        await loadOverview();
      }
    } catch {
      setError("Could not update chunk tags.");
    }
  }

  async function handleHeldAction(
    questionId: string,
    action: "approve" | "retire" | "fix",
    stem?: string,
    explanation?: string
  ) {
    setError(null);
    try {
      const res = await fetch("/api/admin/held", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, action, stem, explanation }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not update that question.");
        return;
      }
      setEditingQuestionId(null);
      setNotice(
        action === "retire"
          ? "Question retired."
          : "Question approved and added to the live pool."
      );
      await loadOverview();
    } catch {
      setError("Could not reach the server. Please try again.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#dfdcd2] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#0d5c46] mb-1">
            Study Files & AI Question Pool
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141e1b]">
            Admin Console
          </h1>
          <p className="text-xs text-[#5c6863] mt-1">
            Upload reviewer PDFs and notes so the app can read them and build fresh questions, flashcards, and study cards.
          </p>
        </div>

        {/* 4 Section 7.2 Screen Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#e8e6de] border border-[#d8d5c9] text-xs font-bold self-start sm:self-auto overflow-x-auto">
          <button
            onClick={() => setActiveTab("files")}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "files"
                ? "bg-[#0b1d18] text-white shadow-2xs"
                : "text-[#5c6863] hover:text-[#141e1b]"
            }`}
          >
            Files ({files.length})
          </button>
          <button
            onClick={() => setActiveTab("pool")}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "pool"
                ? "bg-[#0b1d18] text-white shadow-2xs"
                : "text-[#5c6863] hover:text-[#141e1b]"
            }`}
          >
            Question pool
          </button>
          <button
            onClick={() => setActiveTab("checking")}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "checking"
                ? "bg-[#0b1d18] text-white shadow-2xs"
                : "text-[#5c6863] hover:text-[#141e1b]"
            }`}
          >
            Needs checking ({needsChecking.length})
          </button>
          <button
            onClick={() => setActiveTab("usage")}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "usage"
                ? "bg-[#0b1d18] text-white shadow-2xs"
                : "text-[#5c6863] hover:text-[#141e1b]"
            }`}
          >
            Usage
          </button>
        </div>
      </div>

      {/* Notices & Errors */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-900 text-xs font-bold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={loadOverview}
            className="min-h-[36px] px-3 py-1 rounded-lg bg-white border border-rose-500/30 text-xs font-bold cursor-pointer"
          >
            Try again
          </button>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-950 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#0d5c46] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* SCREEN 1: FILES (Section 7.2.1) */}
      {activeTab === "files" && (
        <div className="space-y-6">
          {/* Upload Card */}
          <div className="rounded-3xl border border-[#dedad0] bg-white p-6 sm:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#141e1b]">
                  Upload study file
                </h2>
                <p className="text-xs text-[#5c6863]">
                  Upload a PDF, Word document (.docx), or text notes (.txt, .md) to your private S3 bucket.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-[#141e1b]">Subject:</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-xs font-bold text-[#141e1b]"
                >
                  <option value="auto">Let AI decide</option>
                  <option value="verbal">Verbal</option>
                  <option value="analytical">Analytical</option>
                  <option value="numerical">Numerical</option>
                  <option value="general_info">General Information</option>
                  <option value="clerical">Clerical</option>
                </select>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.docx"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileSelected(f);
              }}
              className="hidden"
            />

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleFileSelected(f);
              }}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#d5d1c5] hover:border-[#0d5c46] rounded-2xl p-8 text-center bg-[#faf9f5] transition-all cursor-pointer space-y-2"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#0d5c46]/10 text-[#0d5c46] mx-auto flex items-center justify-center">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div className="text-sm font-extrabold text-[#141e1b]">
                {uploading
                  ? "Uploading and reading file..."
                  : "Drag and drop a file here, or tap to choose"}
              </div>
              <p className="text-xs text-[#5c6863]">
                Accepted files: .pdf, .txt, .md, and .docx
              </p>
            </div>
          </div>

          {/* Uploaded Files List */}
          <div className="rounded-3xl border border-[#dedad0] bg-white p-6 space-y-4">
            <h2 className="text-base font-extrabold text-[#141e1b]">
              Uploaded files ({files.length})
            </h2>

            {loading ? (
              <p className="text-xs text-[#5c6863] py-6 text-center">
                Loading uploaded files...
              </p>
            ) : files.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#faf9f5] border border-[#ece9e0] text-center space-y-1">
                <p className="text-sm font-bold text-[#141e1b]">
                  No study files uploaded yet.
                </p>
                <p className="text-xs text-[#5c6863]">
                  Upload your first file above to create chunks, questions, and study cards.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {files.map((file) => {
                  const isExpanded = expandedFileId === file.resourceId;
                  return (
                    <div
                      key={file.resourceId}
                      className="rounded-2xl border border-[#e5e2d9] bg-[#faf9f5] p-4 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <FileText className="w-4 h-4 text-[#0d5c46]" />
                            <span className="text-sm font-extrabold text-[#141e1b]">
                              {file.fileName}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-lg bg-white border border-[#dedad0] text-[11px] font-bold text-[#141e1b]">
                              {file.category
                                ? CATEGORY_LABELS[file.category]
                                : "Let AI decide"}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold ${
                                file.statusWord === "Ready"
                                  ? "bg-emerald-500/15 text-emerald-900"
                                  : file.statusWord === "Problem"
                                  ? "bg-rose-500/15 text-rose-900"
                                  : "bg-amber-500/20 text-amber-900"
                              }`}
                            >
                              {file.statusWord}
                            </span>
                          </div>
                          <div className="text-xs text-[#5c6863]">
                            Uploaded {new Date(file.createdAt).toLocaleDateString()} ·{" "}
                            {file.chunkCount} chunks extracted
                          </div>
                          {file.statusWord === "Problem" && file.errorMessage && (
                            <p className="text-xs font-semibold text-rose-800 mt-1">
                              {file.errorMessage}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-center">
                          {file.statusWord === "Problem" && (
                            <button
                              onClick={() => handleRetryFile(file.resourceId)}
                              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0d5c46] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Try again</span>
                            </button>
                          )}

                          {file.chunkCount > 0 && (
                            <button
                              onClick={() =>
                                setExpandedFileId(
                                  isExpanded ? null : file.resourceId
                                )
                              }
                              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#d5d1c5] bg-white text-xs font-bold text-[#141e1b] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>Chunks ({file.chunkCount})</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}

                          <button
                            onClick={() =>
                              handleRemoveFile(file.resourceId, file.fileName)
                            }
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-rose-500/30 bg-white hover:bg-rose-500/10 text-rose-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>

                      {/* Expandable Chunks Inspector (Admin can fix proposed tags) */}
                      {isExpanded && file.chunks.length > 0 && (
                        <div className="pt-3 border-t border-[#e5e2d9] space-y-2.5">
                          <div className="text-xs font-bold text-[#5c6863]">
                            Extracted chunks (you can adjust subject and topic tags below):
                          </div>
                          {file.chunks.map((chunk) => (
                            <div
                              key={`${chunk.resourceId}#${chunk.chunkIndex}`}
                              className="p-3.5 rounded-xl bg-white border border-[#dedad0] space-y-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-extrabold text-[#141e1b]">
                                  Chunk #{chunk.chunkIndex + 1}
                                </span>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <select
                                    value={chunk.category}
                                    onChange={(e) =>
                                      handleUpdateChunkTag(
                                        chunk.resourceId,
                                        chunk.chunkIndex,
                                        e.target.value as Category,
                                        chunk.topic
                                      )
                                    }
                                    className="px-2.5 py-1 rounded-lg border border-[#d5d1c5] bg-[#faf9f5] text-xs font-bold"
                                  >
                                    <option value="verbal">Verbal</option>
                                    <option value="analytical">Analytical</option>
                                    <option value="numerical">Numerical</option>
                                    <option value="general_info">General Information</option>
                                    <option value="clerical">Clerical</option>
                                  </select>
                                  <input
                                    type="text"
                                    defaultValue={chunk.topic}
                                    onBlur={(e) => {
                                      const val = e.target.value.trim();
                                      if (val && val !== chunk.topic) {
                                        handleUpdateChunkTag(
                                          chunk.resourceId,
                                          chunk.chunkIndex,
                                          chunk.category,
                                          val
                                        );
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-lg border border-[#d5d1c5] bg-[#faf9f5] text-xs font-semibold w-44"
                                  />
                                </div>
                              </div>
                              <p className="text-xs text-[#2c3834] line-clamp-3 leading-relaxed">
                                {chunk.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SCREEN 2: QUESTION POOL (Section 7.2.2) */}
      {activeTab === "pool" && (
        <div className="rounded-3xl border border-[#dedad0] bg-white p-6 space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-[#141e1b]">
              Question pool by subject and topic
            </h2>
            <p className="text-xs text-[#5c6863]">
              Live questions are ready for learners. You can create more questions from your uploaded study files at any time.
            </p>
          </div>

          <div className="divide-y divide-[#ece9e0]">
            {pool.map((row) => {
              const key = `${row.category}#${row.topic}`;
              const countToCreate = requestCounts[key] ?? 5;

              return (
                <div
                  key={key}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="text-sm font-bold text-[#141e1b]">
                    {CATEGORY_LABELS[row.category]} · {row.topic}:{" "}
                    <span className="text-[#0d5c46] font-extrabold">
                      {row.liveCount} live
                    </span>
                    ,{" "}
                    <span className="text-amber-800 font-semibold">
                      {row.heldCount} need checking
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={25}
                      value={countToCreate}
                      onChange={(e) =>
                        setRequestCounts((prev) => ({
                          ...prev,
                          [key]: Math.max(1, Math.min(25, Number(e.target.value) || 5)),
                        }))
                      }
                      className="w-16 min-h-[40px] px-2.5 py-1 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-xs font-bold text-center"
                    />
                    <button
                      onClick={async () => {
                        setError(null);
                        setNotice(null);
                        try {
                          const res = await fetch("/api/admin/generate", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              category: row.category,
                              topic: row.topic,
                              kind: "question",
                              count: countToCreate,
                            }),
                          });
                          const data = await res.json();
                          if (!res.ok) {
                            setError(data.error || "Could not create questions right now.");
                            return;
                          }
                          setNotice(
                            `Created ${data.job?.created || 0} live questions and held ${data.job?.held || 0} for checking (${CATEGORY_LABELS[row.category]} · ${row.topic}).`
                          );
                          await loadOverview();
                        } catch {
                          setError("Could not reach the server. Please try again.");
                        }
                      }}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Make more questions</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SCREEN 3: NEEDS CHECKING (Section 7.2.3) */}
      {activeTab === "checking" && (
        <div className="rounded-3xl border border-[#dedad0] bg-white p-6 space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-[#141e1b]">
              Needs checking ({needsChecking.length})
            </h2>
            <p className="text-xs text-[#5c6863]">
              Questions held back by the verification check or reported by learners. Fix, approve, or retire each item.
            </p>
          </div>

          {needsChecking.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#faf9f5] border border-[#ece9e0] text-center">
              <p className="text-sm font-bold text-[#141e1b]">
                Nothing needs checking right now.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {needsChecking.map((q) => {
                const isEditing = editingQuestionId === q.questionId;
                return (
                  <div
                    key={q.questionId}
                    className="p-5 rounded-2xl border border-[#e5e2d9] bg-[#faf9f5] space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-[#0b1d18] text-white font-bold">
                        {CATEGORY_LABELS[q.category]} · {q.topic}
                      </span>
                      {q.reportCount > 0 && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-rose-500/15 text-rose-900 font-bold">
                          Reported {q.reportCount}x
                        </span>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="space-y-3">
                        <textarea
                          rows={3}
                          value={editStem}
                          onChange={(e) => setEditStem(e.target.value)}
                          className="w-full p-3 rounded-xl border border-[#d5d1c5] bg-white text-xs"
                        />
                        <textarea
                          rows={2}
                          value={editExplanation}
                          onChange={(e) => setEditExplanation(e.target.value)}
                          className="w-full p-3 rounded-xl border border-[#d5d1c5] bg-white text-xs"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              handleHeldAction(
                                q.questionId,
                                "fix",
                                editStem,
                                editExplanation
                              )
                            }
                            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0d5c46] text-white text-xs font-bold cursor-pointer"
                          >
                            Save & Approve
                          </button>
                          <button
                            onClick={() => setEditingQuestionId(null)}
                            className="min-h-[40px] px-4 py-1.5 rounded-xl border border-[#d5d1c5] bg-white text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm font-bold text-[#141e1b] whitespace-pre-line">
                          {q.stem}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {q.options.map((opt) => (
                            <div
                              key={opt.id}
                              className={`p-2.5 rounded-xl border ${
                                opt.id === q.correctOptionId
                                  ? "bg-emerald-500/10 border-emerald-600/40 font-bold text-emerald-950"
                                  : "bg-white border-[#dedad0] text-[#5c6863]"
                              }`}
                            >
                              {opt.text}
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-[#5c6863]">
                          <strong>Explanation:</strong> {q.explanation}
                        </p>

                        <div className="flex items-center gap-2 pt-2">
                          <button
                            onClick={() => {
                              setEditingQuestionId(q.questionId);
                              setEditStem(q.stem);
                              setEditExplanation(q.explanation);
                            }}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#d5d1c5] bg-white text-xs font-bold text-[#141e1b] cursor-pointer"
                          >
                            Fix
                          </button>
                          <button
                            onClick={() =>
                              handleHeldAction(q.questionId, "approve")
                            }
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0d5c46] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() =>
                              handleHeldAction(q.questionId, "retire")
                            }
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-rose-500/30 bg-white text-rose-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Retire</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SCREEN 4: USAGE (Section 7.2.4) */}
      {activeTab === "usage" && (
        <div className="rounded-3xl border border-[#dedad0] bg-white p-6 space-y-5">
          <div>
            <h2 className="text-base font-extrabold text-[#141e1b]">
              Monthly AI generation usage ({usage?.month || "Current month"})
            </h2>
            <p className="text-xs text-[#5c6863]">
              Summary of questions and study cards created this month from your uploaded files.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-[#faf9f5] border border-[#e5e2d9] space-y-1">
              <div className="text-xs font-bold text-[#5c6863]">
                Questions made this month
              </div>
              <div className="text-3xl font-black text-[#141e1b]">
                {usage?.questionsCreated ?? 0}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#faf9f5] border border-[#e5e2d9] space-y-1">
              <div className="text-xs font-bold text-[#5c6863]">
                Flashcards & feed cards made
              </div>
              <div className="text-3xl font-black text-[#141e1b]">
                {usage?.cardsCreated ?? 0}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#faf9f5] border border-[#e5e2d9] space-y-1">
              <div className="text-xs font-bold text-[#5c6863]">
                Generation batches run
              </div>
              <div className="text-3xl font-black text-[#141e1b]">
                {usage?.jobsRun ?? 0}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#f4f3ee] border border-[#dedad0] text-xs text-[#1c2824] font-semibold">
            <strong>Rough cost note:</strong>{" "}
            {usage?.estimatedCostNote ||
              "About $0.00 USD this month (Amazon Nova Lite in ap-southeast-2)."}
          </div>
        </div>
      )}
    </div>
  );
}
