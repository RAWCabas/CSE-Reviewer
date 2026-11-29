"use client";

import { useEffect, useState, useCallback } from "react";
import { usePathname } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import LoginPage from "@/app/login/page";
import { SessionUser } from "@/lib/schemas/schema";

export function AuthShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checking, setChecking] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data?.user || null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
    const handleAuthChange = () => {
      checkSession();
    };
    window.addEventListener("cse-auth-change", handleAuthChange);
    return () => window.removeEventListener("cse-auth-change", handleAuthChange);
  }, [pathname, checkSession]);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-3 border-[#0d5c46] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-bold text-[#141e1b]">
            Loading Civil Service Exam Reviewer...
          </p>
        </div>
      </div>
    );
  }

  // Signed-out visitors see Option 1: the Split-Screen Welcome Preview + Sign In / Sign Up Gate
  // without the internal left sidebar or dashboard contents exposed.
  if (!user) {
    return (
      <main className="min-h-screen w-full max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 flex items-center justify-center">
        <div className="w-full">
          <LoginPage />
        </div>
      </main>
    );
  }

  return (
    <>
      <AppNav />
      <div className="md:pl-64 lg:pl-72 flex flex-col min-h-screen">
        <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 pb-24 md:pb-12">
          {children}
        </main>
      </div>
    </>
  );
}
