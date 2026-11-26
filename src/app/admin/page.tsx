import { getRepository } from "@/repositories";
import { SlidersHorizontal, Upload, FileText, CheckCircle2, Shield, Plus, Database } from "lucide-react";

export default async function AdminPage() {
  const repo = getRepository();
  const contentSets = await repo.getContentSets();
  const questions = await repo.getQuestions({ status: "approved" });
  const subjects = await repo.getSubjects();

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
          <SlidersHorizontal className="w-3.5 h-3.5" /> Content Management & Yearly Ingestion
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-1">
          Admin Reviewer Console
        </h1>
        <p className="text-xs text-slate-500">
          Manage evergreen laws and upload yearly Civil Service sample reviewer PDFs or review center notes.
        </p>
      </div>

      {/* Content Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase">Total Questions in Bank</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{questions.length}</div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-0.5">✓ 100% Verified & Live</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase">Active Content Sets</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{contentSets.length}</div>
          <div className="text-[11px] text-blue-600 font-semibold mt-0.5">Core Evergreen + Yearly</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase">Subtest Categories</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{subjects.length}</div>
          <div className="text-[11px] text-slate-500 font-semibold mt-0.5">Prof & Sub-Prof Covered</div>
        </div>
      </div>

      {/* PDF & Note Ingestion Section */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Upload className="w-5 h-5 text-blue-600" /> Yearly Reviewer PDF & Notes Ingestion
        </h2>
        <p className="text-xs text-slate-500">
          Upload new yearly sample reviewer PDFs or review center handouts. The pipeline extracts questions, runs double-pass verification against the key, and stages them for approval.
        </p>

        {/* Upload Box Dropzone */}
        <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-2xl p-8 text-center transition-colors bg-slate-50/50 cursor-pointer">
          <FileText className="w-10 h-10 text-slate-400 mx-auto mb-2" />
          <div className="text-sm font-bold text-slate-800">
            Click to upload CSC Reviewer PDF or Drag & Drop
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Accepts PDF, DOCX, or text notes (up to 50MB)
          </div>
          <button className="mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors">
            Select Resource File
          </button>
        </div>
      </div>

      {/* Content Sets Management */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Database className="w-5 h-5 text-indigo-600" /> Active Content Sets
        </h2>

        <div className="space-y-3">
          {contentSets.map((set) => (
            <div
              key={set.id}
              className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4"
            >
              <div>
                <div className="text-sm font-bold text-slate-900">{set.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Year {set.examYear} • Level: {set.level} • {set.sourceFileNames.join(", ")}
                </div>
              </div>
              <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1 rounded-full">
                Active in Quizzes
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
