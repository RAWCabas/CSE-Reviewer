"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Trash2, AlertTriangle, CheckCircle2, User } from "lucide-react";
import { SessionUser } from "@/lib/schemas/schema";

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        setUser(data?.user || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleDeleteAccount() {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/delete-account", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not delete your account right now.");
        setDeleting(false);
        return;
      }
      window.dispatchEvent(new CustomEvent("cse-auth-change"));
      router.push("/login");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-xl mx-auto p-8 rounded-3xl bg-white border border-[#dedad0] text-center text-xs text-[#5c6863]">
        Loading your account settings...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto p-8 rounded-3xl bg-white border border-[#dedad0] text-center space-y-4">
        <p className="text-sm font-bold text-[#141e1b]">
          You are not signed in right now.
        </p>
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center justify-center px-5 py-2.5 rounded-xl bg-[#0d5c46] text-white text-xs font-bold"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="border-b border-[#dfdcd2] pb-4">
        <h1 className="text-2xl font-extrabold text-[#141e1b]">Account Settings</h1>
        <p className="text-xs text-[#5c6863]">
          Manage your profile and your saved study records.
        </p>
      </div>

      <div className="rounded-3xl bg-white p-6 border border-[#dedad0] space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0d5c46]/10 text-[#0d5c46] flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-[#141e1b]">{user.displayName}</div>
            <div className="text-xs text-[#5c6863]">{user.email}</div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-white p-6 border border-rose-500/30 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-extrabold text-rose-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-700" />
            <span>Delete my account</span>
          </h2>
          <p className="text-xs text-[#5c6863]">
            This permanently removes your practice exams, flashcards progress, study feed history, and Mistake Vault items.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 text-rose-900 text-xs font-semibold">
            {error}
          </div>
        )}

        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-rose-500/40 text-rose-800 hover:bg-rose-500/10 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete my account</span>
          </button>
        ) : (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-3">
            <p className="text-xs font-bold text-rose-950">
              Are you sure? Your study progress cannot be recovered once deleted.
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer"
              >
                {deleting ? "Deleting..." : "Yes, delete everything"}
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#d5d1c5] bg-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
