"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  LayoutDashboard,
  Layers,
  BookOpen,
  FolderArchive,
  SlidersHorizontal,
  GraduationCap,
  CheckCircle2,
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

  function toggleLevel() {
    const next = examLevel === "professional" ? "subprofessional" : "professional";
    setExamLevel(next);
    try {
      localStorage.setItem("cse_preferred_level", next);
      window.dispatchEvent(new CustomEvent("cse-level-change", { detail: next }));
    } catch {}
  }

  const navItems = [
    { label: "Dashboard", href: "/", icon: LayoutDashboard },
    { label: "Exam Studio", href: "/quiz", icon: Layers },
    { label: "Flashcards", href: "/flashcards", icon: Sparkles },
    { label: "Syllabus Notes", href: "/reviewer", icon: BookOpen },
    { label: "Mistake Vault", href: "/vault", icon: FolderArchive },
    { label: "Admin", href: "/admin", icon: SlidersHorizontal },
  ];

  return (
    <>
      {/* Top Header (Desktop & Mobile) - Fitme Design System */}
      <header className="sticky top-0 z-40 w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/75">
        <div className="max-w-7xl mx-auto flex h-14 md:h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
              <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl text-foreground">CSE</span>
                <span className="text-sm font-semibold text-primary">Studio</span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary/10 text-primary font-semibold"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Controls: Exam Track Switcher & Candidate Pill */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleLevel}
              title="Click to switch between Professional and Sub-Professional exam tracks"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors shadow-2xs cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
              <span>
                {examLevel === "professional" ? "Professional Track" : "Sub-Professional Track"}
              </span>
            </button>

            <div className="hidden sm:flex items-center gap-2 pl-2 border-l text-sm text-muted-foreground">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-xs">
                R
              </div>
              <span className="hidden lg:inline font-medium text-foreground text-xs">
                Examinee Workspace
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur border-t px-2 py-1 flex items-center justify-around shadow-lg">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1.5 px-2.5 rounded-lg text-[10px] font-medium transition-colors ${
                isActive
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? "text-primary" : ""}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
