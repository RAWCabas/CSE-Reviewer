"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  Terminal,
  Layers,
  BookOpen,
  ShieldAlert,
  SlidersHorizontal,
  Scale,
  Award,
  CheckCircle2,
  Sparkles,
  ChevronRight,
} from "lucide-react";

export function AppNav() {
  const pathname = usePathname();
  const [examLevel, setExamLevel] = useState<"professional" | "subprofessional">("professional");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cse_preferred_level");
      if (saved === "professional" || saved === "subprofessional") {
        setExamLevel(saved);
      }
    } catch {}
  }, []);

  function selectLevel(level: "professional" | "subprofessional") {
    setExamLevel(level);
    try {
      localStorage.setItem("cse_preferred_level", level);
      window.dispatchEvent(new CustomEvent("cse-level-change", { detail: level }));
    } catch {}
  }

  const navGroups = [
    {
      group: "Study & Practice",
      items: [
        { label: "Command Center", href: "/", icon: Compass, badge: null },
        { label: "Exam Terminal", href: "/quiz", icon: Terminal, badge: "Timed" },
        { label: "Flashcard Decks", href: "/flashcards", icon: Layers, badge: "SRS" },
        { label: "Law & Syllabus Codex", href: "/reviewer", icon: BookOpen, badge: null },
      ],
    },
    {
      group: "Diagnostics & Bank",
      items: [
        { label: "Mistake Vault", href: "/vault", icon: ShieldAlert, badge: "2-Strike" },
        { label: "Resource Curator", href: "/admin", icon: SlidersHorizontal, badge: null },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);

  return (
    <>
      {/* DESKTOP LEFT SIDEBAR SHELL - Deep Obsidian Forest Palette */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 z-40 bg-[#0b1d18] text-[#e6f0ec] border-r border-[#18352c] select-none">
        {/* Brand Header */}
        <div className="p-5 border-b border-[#18352c] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center shadow-md shadow-emerald-950/50 border border-emerald-400/30">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base tracking-tight text-white">
                  CIVIL SERVICE
                </span>
              </div>
              <span className="text-[11px] font-medium text-emerald-400/90 tracking-wide block">
                Eligibility Mastery Suite
              </span>
            </div>
          </Link>
        </div>

        {/* Exam Track Selector Segment inside Sidebar */}
        <div className="px-4 pt-4 pb-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#7fa397] mb-1.5 px-1">
            Examination Track
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#071310] border border-[#18352c]">
            <button
              onClick={() => selectLevel("professional")}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                examLevel === "professional"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-[#8ab0a3] hover:text-white"
              }`}
            >
              Professional
            </button>
            <button
              onClick={() => selectLevel("subprofessional")}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                examLevel === "subprofessional"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-[#8ab0a3] hover:text-white"
              }`}
            >
              Sub-Prof
            </button>
          </div>
          <div className="text-[10px] text-[#7fa397] mt-1.5 px-1 flex items-center justify-between">
            <span>{examLevel === "professional" ? "170 Items • 190 Mins" : "165 Items • 160 Mins"}</span>
            <span className="text-amber-400 font-semibold">80.0% Pass</span>
          </div>
        </div>

        {/* Navigation Groups */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {navGroups.map((group) => (
            <div key={group.group} className="space-y-1">
              <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#6c9286] mb-2">
                {group.group}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-xs"
                        : "text-[#9cbab0] hover:bg-[#122b24] hover:text-white border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`w-4 h-4 transition-colors ${
                          isActive
                            ? "text-emerald-400"
                            : "text-[#71968a] group-hover:text-emerald-400"
                        }`}
                      />
                      <span>{item.label}</span>
                    </div>

                    {item.badge ? (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                          isActive
                            ? "bg-emerald-400/20 text-emerald-200"
                            : "bg-[#142e27] text-[#8ab0a3]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : (
                      isActive && <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* Bottom Statutory Benchmark Card in Sidebar */}
        <div className="p-4 m-3 rounded-2xl bg-gradient-to-b from-[#112a23] to-[#081612] border border-[#1d4035] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
              <Award className="w-3.5 h-3.5" /> CSC Standard
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
              Evergreen v2026
            </span>
          </div>
          <p className="text-[11px] text-[#9cbab0] leading-relaxed">
            Includes <strong className="text-white">R.A. 6713</strong>,{" "}
            <strong className="text-white">1987 Constitution</strong>, Quantitative Word Problems & Verbal roots.
          </p>
          <Link
            href="/quiz?type=sprint"
            className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Launch 10-Item Sprint</span>
          </Link>
        </div>
      </aside>

      {/* MOBILE TOP HEADER */}
      <header className="md:hidden sticky top-0 z-40 bg-[#0b1d18] text-white border-b border-[#18352c] px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
            <Scale className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight block leading-none">
              CIVIL SERVICE
            </span>
            <span className="text-[10px] text-emerald-400 font-medium">
              Eligibility Suite
            </span>
          </div>
        </Link>

        <button
          onClick={() =>
            selectLevel(examLevel === "professional" ? "subprofessional" : "professional")
          }
          className="px-2.5 py-1 rounded-lg bg-[#132f27] border border-emerald-500/30 text-emerald-300 text-[11px] font-bold"
        >
          {examLevel === "professional" ? "Prof Track" : "Sub-Prof"}
        </button>
      </header>

      {/* MOBILE BOTTOM NAVIGATION DOCK */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0b1d18]/95 backdrop-blur border-t border-[#18352c] px-1.5 py-1 flex items-center justify-around shadow-2xl">
        {allItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-colors ${
                isActive ? "text-emerald-400" : "text-[#8ab0a3]"
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-[56px]">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
