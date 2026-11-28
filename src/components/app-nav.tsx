"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Terminal,
  Layers,
  BookOpen,
  ShieldAlert,
  SlidersHorizontal,
  Scale,
  Sparkles,
  ChevronRight,
  LogOut,
  LogIn,
  Settings,
  Newspaper,
} from "lucide-react";
import { SessionUser } from "@/lib/schemas/schema";
import { EXAM_TRACK_CONFIG } from "@/lib/config";

/**
 * Pure helper (Section 8.2 & Section 13):
 * The sidebar shows the ADMIN block ONLY when the verified token has the `admin` group.
 */
export function shouldShowAdminSection(user: SessionUser | null): boolean {
  return Boolean(user && user.isAdmin && user.groups.includes("admin"));
}

export function AppNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [examLevel, setExamLevel] = useState<"professional" | "subprofessional">("professional");
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [vaultCount, setVaultCount] = useState<number>(0);

  function loadSessionAndStats() {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        setSessionUser(data?.user || null);
      })
      .catch(() => setSessionUser(null));

    fetch("/api/stats")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (typeof data?.activeMistakes === "number") {
          setVaultCount(data.activeMistakes);
        }
      })
      .catch(() => {});
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cse_preferred_level");
      if (saved === "professional" || saved === "subprofessional") {
        setExamLevel(saved);
      }
    } catch {}

    loadSessionAndStats();

    const handleAuthChange = () => loadSessionAndStats();
    window.addEventListener("cse-auth-change", handleAuthChange);
    return () => window.removeEventListener("cse-auth-change", handleAuthChange);
  }, [pathname]);

  function selectLevel(level: "professional" | "subprofessional") {
    setExamLevel(level);
    try {
      localStorage.setItem("cse_preferred_level", level);
      window.dispatchEvent(new CustomEvent("cse-level-change", { detail: level }));
    } catch {}
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setSessionUser(null);
    router.push("/login");
    router.refresh();
  }

  const trackMeta = EXAM_TRACK_CONFIG[examLevel];
  const showAdmin = shouldShowAdminSection(sessionUser);

  const studyItems = [
    { label: "Dashboard", href: "/", icon: Compass },
    { label: "Study Feed", href: "/feed", icon: Newspaper },
    { label: "Flashcards", href: "/flashcards", icon: Layers },
    { label: "Law & Syllabus Codex", href: "/reviewer", icon: BookOpen },
    { label: "Exam Terminal", href: "/quiz", icon: Terminal },
  ];

  const mistakeItems = [
    {
      label: "Mistake Vault",
      href: "/vault",
      icon: ShieldAlert,
      badge: vaultCount > 0 ? String(vaultCount) : null,
    },
  ];

  const mobileItems = [...studyItems.slice(0, 4), studyItems[4], mistakeItems[0]];

  return (
    <>
      {/* DESKTOP LEFT SIDEBAR SHELL */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 z-40 bg-[#0b1d18] text-[#e6f0ec] border-r border-[#18352c] select-none">
        {/* Brand Header */}
        <div className="p-5 border-b border-[#18352c] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center shadow-md shadow-emerald-950/50 border border-emerald-400/30">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-white block">
                CIVIL SERVICE
              </span>
              <span className="text-[11px] font-medium text-emerald-400/90 tracking-wide block">
                Exam Reviewer
              </span>
            </div>
          </Link>
        </div>

        {/* Examination Track Switch (Section 3) */}
        <div className="px-4 pt-4 pb-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#8ab0a3] mb-1.5 px-1">
            Examination Track
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#071310] border border-[#18352c]">
            <button
              onClick={() => selectLevel("professional")}
              className={`min-h-[38px] py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                examLevel === "professional"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-[#9cbab0] hover:text-white"
              }`}
            >
              Professional
            </button>
            <button
              onClick={() => selectLevel("subprofessional")}
              className={`min-h-[38px] py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                examLevel === "subprofessional"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-[#9cbab0] hover:text-white"
              }`}
            >
              Sub-Prof
            </button>
          </div>
          <div className="text-[11px] text-[#b4cfc6] mt-1.5 px-1">
            {trackMeta.totalQuestions} questions · {trackMeta.totalMinutes} minutes · pass at{" "}
            {trackMeta.passingPercent}%
          </div>
        </div>

        {/* Navigation Groups (Section 3) */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {/* Group 1: STUDY & PRACTICE */}
          <div className="space-y-1">
            <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#8ab0a3] mb-2">
              STUDY & PRACTICE
            </div>
            {studyItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-xs"
                      : "text-[#c2dad2] hover:bg-[#122b24] hover:text-white border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 transition-colors ${
                        isActive
                          ? "text-emerald-400"
                          : "text-[#8ab0a3] group-hover:text-emerald-400"
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />}
                </Link>
              );
            })}
          </div>

          {/* Group 2: CHECK YOUR MISTAKES */}
          <div className="space-y-1">
            <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#8ab0a3] mb-2">
              CHECK YOUR MISTAKES
            </div>
            {mistakeItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-xs"
                      : "text-[#c2dad2] hover:bg-[#122b24] hover:text-white border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 transition-colors ${
                        isActive
                          ? "text-emerald-400"
                          : "text-[#8ab0a3] group-hover:text-emerald-400"
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-500 text-[#0b1d18]">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Group 3: ADMIN (Shown ONLY when verified token has `admin` group) */}
          {showAdmin && (
            <div className="space-y-1">
              <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-2">
                ADMIN
              </div>
              <Link
                href="/admin"
                className={`group min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  pathname.startsWith("/admin")
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-xs"
                    : "text-[#c2dad2] hover:bg-[#122b24] hover:text-white border border-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                  <span>Admin Console</span>
                </div>
              </Link>
            </div>
          )}
        </div>

        {/* Sidebar Footer: Quick practice + Sign in/out (CSC Standard box removed per owner decision #9) */}
        <div className="p-4 border-t border-[#18352c] space-y-2.5">
          <Link
            href="/quiz"
            className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Quick practice</span>
          </Link>

          {sessionUser ? (
            <div className="flex items-center justify-between pt-1">
              <Link
                href="/settings"
                className="flex items-center gap-2 text-xs text-[#c2dad2] hover:text-white truncate max-w-[140px]"
                title="Account Settings"
              >
                <Settings className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{sessionUser.displayName}</span>
              </Link>
              <button
                onClick={handleSignOut}
                className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold text-[#9cbab0] hover:text-white hover:bg-[#142e27] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="w-full min-h-[40px] py-2 px-3 rounded-xl border border-[#234b3f] hover:bg-[#122b24] text-[#e6f0ec] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in</span>
            </Link>
          )}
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
              Exam Reviewer
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              selectLevel(examLevel === "professional" ? "subprofessional" : "professional")
            }
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#132f27] border border-emerald-500/30 text-emerald-300 text-[11px] font-bold"
          >
            {examLevel === "professional" ? "Professional" : "Sub-Prof"}
          </button>
          {sessionUser ? (
            <button
              onClick={handleSignOut}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#132f27] text-xs font-bold text-[#c2dad2]"
            >
              Sign out
            </button>
          ) : (
            <Link
              href="/login"
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center"
            >
              Sign in
            </Link>
          )}
        </div>
      </header>

      {/* MOBILE BOTTOM NAVIGATION DOCK */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0b1d18]/95 backdrop-blur border-t border-[#18352c] px-1.5 py-1 flex items-center justify-around shadow-2xl">
        {mobileItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`min-h-[44px] flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-colors ${
                isActive ? "text-emerald-400" : "text-[#9cbab0]"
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
