"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Scale,
  Mail,
  Lock,
  User,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Check,
  Circle,
  BookOpen,
  Layers,
  Clock,
  ShieldAlert,
} from "lucide-react";

type AuthView = "signin" | "signup" | "confirm" | "forgot" | "reset";

function evaluatePasswordRules(pw: string) {
  return [
    {
      id: "length",
      label: "At least 8 characters",
      met: pw.length >= 8,
    },
    {
      id: "upper",
      label: "At least 1 uppercase letter (A-Z)",
      met: /[A-Z]/.test(pw),
    },
    {
      id: "lower",
      label: "At least 1 lowercase letter (a-z)",
      met: /[a-z]/.test(pw),
    },
    {
      id: "number",
      label: "At least 1 number (0-9)",
      met: /[0-9]/.test(pw),
    },
    {
      id: "symbol",
      label: "At least 1 symbol (!@#$%^&*-_)",
      met: /[!@#$%^&*\-_+=.?]/.test(pw),
    },
  ];
}

export default function LoginPage() {
  const router = useRouter();
  const [view, setView] = useState<AuthView>("signin");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // Show / Hide password toggles
  const [showSignInPw, setShowSignInPw] = useState(false);
  const [showSignUpPw, setShowSignUpPw] = useState(false);
  const [showSignUpConfirmPw, setShowSignUpConfirmPw] = useState(false);
  const [showResetPw, setShowResetPw] = useState(false);
  const [showResetConfirmPw, setShowResetConfirmPw] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function switchView(next: AuthView) {
    setError(null);
    setMessage(null);
    setView(next);
  }

  function finishSignInRedirect() {
    window.dispatchEvent(new CustomEvent("cse-auth-change"));
    router.push("/");
    router.refresh();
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
        setMessage(
          "Please enter the code we sent to your email to finish setting up your account."
        );
        setView("confirm");
        return;
      }

      if (!res.ok) {
        setError(
          data.error ||
            "Could not sign you in. Please check your email and password."
        );
        return;
      }

      finishSignInRedirect();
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

    const rules = evaluatePasswordRules(password);
    const unmet = rules.find((r) => !r.met);
    if (unmet) {
      setError(`Password requirement not met: ${unmet.label}.`);
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match. Please check Confirm password.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(
          data.error || "Could not create your account. Please try again."
        );
        return;
      }

      if (data.user?.confirmed) {
        const loginRes = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (loginRes.ok) {
          finishSignInRedirect();
          return;
        }
      }

      setMessage(
        `We sent a confirmation code to ${
          data.user?.destination || email
        }. Enter it below.`
      );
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
          finishSignInRedirect();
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

      setMessage(
        `We sent a reset code to ${
          data.destination || email
        }. Enter it below with your new password.`
      );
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

    const rules = evaluatePasswordRules(newPassword);
    const unmet = rules.find((r) => !r.met);
    if (unmet) {
      setError(`Password requirement not met: ${unmet.label}.`);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError("Your new passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, newPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(
          data.error || "Could not reset your password. Please try again."
        );
        return;
      }

      setPassword("");
      setConfirmPassword("");
      setCode("");
      setNewPassword("");
      setConfirmNewPassword("");
      setMessage(
        "Your password has been updated. Please sign in with your new password."
      );
      setView("signin");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const signUpRules = evaluatePasswordRules(password);
  const resetRules = evaluatePasswordRules(newPassword);

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-6 px-4">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-[#dedad0] shadow-md bg-white">
        {/* LEFT 5 COLS: Deep Obsidian Forest Welcome Preview Panel */}
        <div className="lg:col-span-5 bg-[#0b1d18] text-white p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-16 -bottom-16 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

          <div className="space-y-6 relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center shadow-md border border-emerald-400/30">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight text-white block">
                  CIVIL SERVICE
                </span>
                <span className="text-xs font-medium text-emerald-400 block">
                  Exam Reviewer
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#14332a] border border-emerald-500/30 text-amber-300 text-xs font-bold">
                <span>Passing score: 80%</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug text-white">
                Prepare for the Philippine Civil Service Exam
              </h2>
              <p className="text-xs sm:text-sm text-[#c2dad2] leading-relaxed">
                Sign in or create your personal account to save your study progress, track your scores by subject, and practice with fresh questions.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#102922] border border-[#1c4338]">
                <BookOpen className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-extrabold text-white">
                    Study Feed & Law Notes
                  </div>
                  <p className="text-[11px] text-[#b4cfc6]">
                    Read short study cards, worked examples, and mini quizzes on your phone or laptop.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#102922] border border-[#1c4338]">
                <Layers className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-extrabold text-white">
                    Daily Flashcards
                  </div>
                  <p className="text-[11px] text-[#b4cfc6]">
                    Review R.A. 6713, the 1987 Constitution, vocabulary, and math formulas in minutes.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#102922] border border-[#1c4338]">
                <Clock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-extrabold text-white">
                    Timed Practice Exams & Mistake Vault
                  </div>
                  <p className="text-[11px] text-[#b4cfc6]">
                    Take 10-question quick quizzes or 50-question standard exams and clear the questions you missed.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-[#18352c] text-[11px] text-[#8ab0a3] relative z-10">
            Professional (170 questions · 190 minutes) & Sub-Professional (165 questions · 160 minutes)
          </div>
        </div>

        {/* RIGHT 7 COLS: Sign In / Create Account Card */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            {/* Header */}
            <div>
              <h1 className="text-2xl font-extrabold text-[#141e1b]">
                {view === "signin" && "Sign in to your account"}
                {view === "signup" && "Create your study account"}
                {view === "confirm" && "Enter your email code"}
                {view === "forgot" && "Reset your password"}
                {view === "reset" && "Choose a new password"}
              </h1>
              <p className="text-xs text-[#5c6863] mt-1">
                {view === "signin" &&
                  "Enter your email and password to open your dashboard."}
                {view === "signup" &&
                  "Fill in your details below to start your review."}
                {view === "confirm" &&
                  "Check your email inbox for the 6-digit verification code."}
                {view === "forgot" &&
                  "We will send a 6-digit reset code to your email address."}
                {view === "reset" &&
                  "Enter the code from your email and pick a new password."}
              </p>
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
                  <label className="text-xs font-bold text-[#141e1b] block">
                    Email address
                  </label>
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
                    <label className="text-xs font-bold text-[#141e1b]">
                      Password
                    </label>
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
                      type={showSignInPw ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignInPw((prev) => !prev)}
                      aria-label={
                        showSignInPw ? "Hide password" : "Show password"
                      }
                      className="absolute right-2.5 top-2 min-h-[30px] px-2 py-1 rounded-lg text-[#5c6863] hover:text-[#141e1b] cursor-pointer"
                    >
                      {showSignInPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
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
                  <label className="text-xs font-bold text-[#141e1b] block">
                    Your name
                  </label>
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
                  <label className="text-xs font-bold text-[#141e1b] block">
                    Email address
                  </label>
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
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#5c6863] absolute left-3.5 top-3.5" />
                    <input
                      type={showSignUpPw ? "text" : "password"}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpPw((prev) => !prev)}
                      aria-label={
                        showSignUpPw ? "Hide password" : "Show password"
                      }
                      className="absolute right-2.5 top-2 min-h-[30px] px-2 py-1 rounded-lg text-[#5c6863] hover:text-[#141e1b] cursor-pointer"
                    >
                      {showSignUpPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Live Password Guidelines Checklist */}
                <div className="p-3.5 rounded-2xl bg-[#f4f3ee] border border-[#e2dfd5] space-y-1.5">
                  <div className="text-[11px] font-extrabold text-[#141e1b]">
                    Password requirements:
                  </div>
                  <ul className="space-y-1">
                    {signUpRules.map((rule) => (
                      <li
                        key={rule.id}
                        className={`text-xs flex items-center gap-2 font-semibold ${
                          rule.met ? "text-[#0d5c46]" : "text-[#5c6863]"
                        }`}
                      >
                        {rule.met ? (
                          <Check className="w-3.5 h-3.5 text-[#0d5c46] shrink-0" />
                        ) : (
                          <Circle className="w-3 h-3 text-[#9a968c] shrink-0" />
                        )}
                        <span>{rule.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#141e1b] block">
                    Confirm password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#5c6863] absolute left-3.5 top-3.5" />
                    <input
                      type={showSignUpConfirmPw ? "text" : "password"}
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpConfirmPw((prev) => !prev)}
                      aria-label={
                        showSignUpConfirmPw
                          ? "Hide confirm password"
                          : "Show confirm password"
                      }
                      className="absolute right-2.5 top-2 min-h-[30px] px-2 py-1 rounded-lg text-[#5c6863] hover:text-[#141e1b] cursor-pointer"
                    >
                      {showSignUpConfirmPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {confirmPassword.length > 0 && (
                    <p
                      className={`text-[11px] font-bold ${
                        password === confirmPassword
                          ? "text-[#0d5c46]"
                          : "text-rose-700"
                      }`}
                    >
                      {password === confirmPassword
                        ? "Passwords match"
                        : "Passwords do not match yet"}
                    </p>
                  )}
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
                  <label className="text-xs font-bold text-[#141e1b] block">
                    Email address
                  </label>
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
                    New password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#5c6863] absolute left-3.5 top-3.5" />
                    <input
                      type={showResetPw ? "text" : "password"}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter your new password"
                      className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPw((prev) => !prev)}
                      aria-label={
                        showResetPw ? "Hide new password" : "Show new password"
                      }
                      className="absolute right-2.5 top-2 min-h-[30px] px-2 py-1 rounded-lg text-[#5c6863] hover:text-[#141e1b] cursor-pointer"
                    >
                      {showResetPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#f4f3ee] border border-[#e2dfd5] space-y-1.5">
                  <div className="text-[11px] font-extrabold text-[#141e1b]">
                    Password requirements:
                  </div>
                  <ul className="space-y-1">
                    {resetRules.map((rule) => (
                      <li
                        key={rule.id}
                        className={`text-xs flex items-center gap-2 font-semibold ${
                          rule.met ? "text-[#0d5c46]" : "text-[#5c6863]"
                        }`}
                      >
                        {rule.met ? (
                          <Check className="w-3.5 h-3.5 text-[#0d5c46] shrink-0" />
                        ) : (
                          <Circle className="w-3 h-3 text-[#9a968c] shrink-0" />
                        )}
                        <span>{rule.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#141e1b] block">
                    Confirm new password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#5c6863] absolute left-3.5 top-3.5" />
                    <input
                      type={showResetConfirmPw ? "text" : "password"}
                      required
                      minLength={8}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-xl border border-[#d5d1c5] bg-[#faf9f5] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetConfirmPw((prev) => !prev)}
                      aria-label={
                        showResetConfirmPw
                          ? "Hide confirm new password"
                          : "Show confirm new password"
                      }
                      className="absolute right-2.5 top-2 min-h-[30px] px-2 py-1 rounded-lg text-[#5c6863] hover:text-[#141e1b] cursor-pointer"
                    >
                      {showResetConfirmPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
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
      </div>
    </div>
  );
}
