"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Scale, Mail, Lock, User, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";

type AuthView = "signin" | "signup" | "confirm" | "forgot" | "reset";

export default function LoginPage() {
  const router = useRouter();
  const [view, setView] = useState<AuthView>("signin");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function switchView(next: AuthView) {
    setError(null);
    setMessage(null);
    setView(next);
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (res.status === 403) {
        setMessage("Please enter the code we sent to your email to finish setting up your account.");
        setView("confirm");
        return;
      }

      if (!res.ok) {
        setError(data.error || "Could not sign you in. Please check your email and password.");
        return;
      }

      window.dispatchEvent(new CustomEvent("cse-auth-change"));
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not create your account. Please try again.");
        return;
      }

      if (data.user?.confirmed) {
        // Auto-sign in when confirmed in dev/local mode
        const loginRes = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (loginRes.ok) {
          window.dispatchEvent(new CustomEvent("cse-auth-change"));
          router.push("/");
          router.refresh();
          return;
        }
      }

      setMessage(`We sent a confirmation code to ${data.user?.destination || email}. Enter it below.`);
      setView("confirm");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/confirm-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "That code did not match. Please try again.");
        return;
      }

      if (password) {
        const loginRes = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (loginRes.ok) {
          window.dispatchEvent(new CustomEvent("cse-auth-change"));
          router.push("/");
          router.refresh();
          return;
        }
      }

      setMessage("Your email is confirmed. You can now sign in.");
      setView("signin");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendCode() {
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/resend-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send a new code right now.");
        return;
      }
      setMessage(`We sent a fresh code to ${data.destination || email}.`);
    } catch {
      setError("Could not reach the server. Please try again.");
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not send a reset code to that email.");
        return;
      }

      setMessage(`We sent a reset code to ${data.destination || email}. Enter it below with your new password.`);
      setView("reset");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, newPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not reset your password. Please try again.");
        return;
      }

      setPassword("");
      setCode("");
      setNewPassword("");
      setMessage("Your password has been updated. Please sign in with your new password.");
      setView("signin");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-[#dedad0] shadow-xs space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#0d5c46] text-white flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#141e1b]">
              {view === "signin" && "Sign in to your account"}
              {view === "signup" && "Create your study account"}
              {view === "confirm" && "Enter your email code"}
              {view === "forgot" && "Reset your password"}
              {view === "reset" && "Choose a new password"}
            </h1>
            <p className="text-xs text-[#5c6863]">
              Philippine Civil Service Examination Reviewer
            </p>
          </div>
        </div>

        {/* Status Alerts */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-900 text-xs font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-950 text-xs font-semibold flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#0d5c46] shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        )}

        {/* VIEW 1: SIGN IN */}
        {view === "signin" && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#141e1b] block">Email address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#5c6863] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#141e1b]">Password</label>
                <button
                  type="button"
                  onClick={() => switchView("forgot")}
                  className="text-xs font-bold text-[#0d5c46] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#5c6863] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? "Signing in..." : "Sign in"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-3 border-t border-[#ece9e0] text-center text-xs text-[#5c6863]">
              New here?{" "}
              <button
                type="button"
                onClick={() => switchView("signup")}
                className="font-extrabold text-[#0d5c46] hover:underline cursor-pointer"
              >
                Sign up for an account
              </button>
            </div>
          </form>
        )}

        {/* VIEW 2: SIGN UP */}
        {view === "signup" && (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#141e1b] block">Your name</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#5c6863] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Juan Dela Cruz"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#141e1b] block">Email address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#5c6863] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#141e1b] block">
                Password (at least 8 characters)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#5c6863] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? "Creating account..." : "Sign up"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-3 border-t border-[#ece9e0] text-center text-xs text-[#5c6863]">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => switchView("signin")}
                className="font-extrabold text-[#0d5c46] hover:underline cursor-pointer"
              >
                Sign in
              </button>
            </div>
          </form>
        )}

        {/* VIEW 3: CONFIRM EMAIL CODE */}
        {view === "confirm" && (
          <form onSubmit={handleConfirmCode} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#141e1b] block">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#141e1b] block">
                Confirmation code from your email
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6-digit code"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm tracking-widest font-bold"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? "Checking code..." : "Confirm email"}</span>
            </button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={handleResendCode}
                className="font-bold text-[#0d5c46] hover:underline cursor-pointer"
              >
                Send code again
              </button>
              <button
                type="button"
                onClick={() => switchView("signin")}
                className="font-semibold text-[#5c6863] hover:text-[#141e1b] cursor-pointer"
              >
                Back to sign in
              </button>
            </div>
          </form>
        )}

        {/* VIEW 4: FORGOT PASSWORD */}
        {view === "forgot" && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#141e1b] block">
                Enter your email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {loading ? "Sending code..." : "Send reset code"}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => switchView("signin")}
                className="text-xs font-bold text-[#5c6863] hover:text-[#141e1b] cursor-pointer"
              >
                Back to sign in
              </button>
            </div>
          </form>
        )}

        {/* VIEW 5: RESET PASSWORD */}
        {view === "reset" && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#141e1b] block">
                Code from your email
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6-digit code"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#141e1b] block">
                New password (at least 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter your new password"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {loading ? "Updating password..." : "Save new password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
