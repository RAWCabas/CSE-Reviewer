import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { BookOpen, Zap, Layers, ShieldAlert, Award, SlidersHorizontal } from "lucide-react";

export const metadata: Metadata = {
  title: "Civil Service Exam Reviewer & Adaptive Quizzer",
  description: "Bite-sized quizzes, 2-minute active recall flashcards, and official CSC 80% benchmark mastery tracking.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CSE Reviewer",
  },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 pb-20 md:pb-6">
        {/* Top Header */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
          <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5 font-bold text-slate-900">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black shadow-xs">
                CSC
              </div>
              <div>
                <div className="text-sm font-extrabold tracking-tight leading-none text-blue-950">
                  CSE Reviewer
                </div>
                <div className="text-[10px] text-blue-600 font-semibold tracking-wide uppercase">
                  Adaptive Prep Hub
                </div>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-slate-600">
              <Link href="/" className="px-3 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors">
                Dashboard
              </Link>
              <Link href="/quiz" className="px-3 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors">
                Quizzes
              </Link>
              <Link href="/flashcards" className="px-3 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors">
                Flashcards
              </Link>
              <Link href="/reviewer" className="px-3 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors">
                Reviewer
              </Link>
              <Link href="/vault" className="px-3 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors">
                Mistake Vault
              </Link>
              <Link href="/admin" className="px-3 py-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors">
                Admin
              </Link>
            </nav>

            {/* Level Indicator Badge */}
            <div className="flex items-center gap-2">
              <span className="text-xs bg-blue-50 text-blue-700 font-semibold px-2.5 py-1 rounded-full border border-blue-200">
                ⭐ Professional Level
              </span>
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>

        {/* Mobile Persistent Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 shadow-lg px-2 py-1.5 flex items-center justify-around">
          <Link
            href="/"
            className="flex flex-col items-center justify-center py-1 px-2 text-slate-600 hover:text-blue-600 active:scale-95 transition-transform"
          >
            <Award className="w-5 h-5" />
            <span className="text-[10px] font-medium mt-0.5">Progress</span>
          </Link>
          <Link
            href="/quiz"
            className="flex flex-col items-center justify-center py-1 px-2 text-slate-600 hover:text-blue-600 active:scale-95 transition-transform"
          >
            <Zap className="w-5 h-5 text-amber-500" />
            <span className="text-[10px] font-medium mt-0.5">Quiz</span>
          </Link>
          <Link
            href="/flashcards"
            className="flex flex-col items-center justify-center py-1 px-2 text-slate-600 hover:text-blue-600 active:scale-95 transition-transform"
          >
            <Layers className="w-5 h-5 text-indigo-500" />
            <span className="text-[10px] font-medium mt-0.5">Drills</span>
          </Link>
          <Link
            href="/reviewer"
            className="flex flex-col items-center justify-center py-1 px-2 text-slate-600 hover:text-blue-600 active:scale-95 transition-transform"
          >
            <BookOpen className="w-5 h-5 text-emerald-500" />
            <span className="text-[10px] font-medium mt-0.5">Notes</span>
          </Link>
          <Link
            href="/vault"
            className="flex flex-col items-center justify-center py-1 px-2 text-slate-600 hover:text-blue-600 active:scale-95 transition-transform"
          >
            <ShieldAlert className="w-5 h-5 text-rose-500" />
            <span className="text-[10px] font-medium mt-0.5">Vault</span>
          </Link>
          <Link
            href="/admin"
            className="flex flex-col items-center justify-center py-1 px-2 text-slate-400 hover:text-slate-600 active:scale-95 transition-transform"
          >
            <SlidersHorizontal className="w-5 h-5" />
            <span className="text-[10px] font-medium mt-0.5">Admin</span>
          </Link>
        </nav>
      </body>
    </html>
  );
}
