"use client";

import { useEffect, useState, useCallback } from "react";
import {
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  X,
} from "lucide-react";
import { Category, CseFlashcard, FlashcardRating } from "@/lib/schemas/schema";
import type { SubjectFlashcardSummary } from "@/services/flashcard-service";

const TIP_STORAGE_KEY = "cse_flashcards_first_tip_dismissed_v1";

export default function FlashcardsPage() {
  const [subjects, setSubjects] = useState<SubjectFlashcardSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFirstTimeTip, setShowFirstTimeTip] = useState(false);

  // Active study session state
  const [activeSubject, setActiveSubject] =
    useState<SubjectFlashcardSummary | null>(null);
  const [sessionCards, setSessionCards] = useState<CseFlashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [submittingRating, setSubmittingRating] = useState(false);

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/flashcards");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load your flashcards.");
        setLoading(false);
        return;
      }
      setSubjects(data.subjects || []);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const dismissed = localStorage.getItem(TIP_STORAGE_KEY);
      if (!dismissed) {
        setShowFirstTimeTip(true);
      }
    } catch {}
    loadSubjects();
  }, [loadSubjects]);

  // Keyboard support: Space flips the current card (Section 5)
  useEffect(() => {
    if (!activeSubject || sessionDone) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && document.activeElement?.tagName !== "BUTTON") {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeSubject, sessionDone]);

  function dismissTip() {
    setShowFirstTimeTip(false);
    try {
      localStorage.setItem(TIP_STORAGE_KEY, "1");
    } catch {}
  }

  function startSubjectSession(subj: SubjectFlashcardSummary) {
    if (subj.dueTodayCount === 0 || subj.cards.length === 0) return;
    setActiveSubject(subj);
    setSessionCards(subj.cards);
    setCurrentIndex(0);
    setIsFlipped(false);
    setSessionDone(false);
  }

  async function handleRate(rating: FlashcardRating) {
    if (!activeSubject || submittingRating) return;
    const currentCard = sessionCards[currentIndex];
    if (!currentCard) return;

    setSubmittingRating(true);
    try {
      await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId: currentCard.cardId,
          rating,
        }),
      });
    } catch {}

    setSubmittingRating(false);
    setIsFlipped(false);

    if (currentIndex + 1 < sessionCards.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setSessionDone(true);
    }
  }

  async function returnToSubjectList() {
    setActiveSubject(null);
    setSessionCards([]);
    setCurrentIndex(0);
    setIsFlipped(false);
    setSessionDone(false);
    await loadSubjects();
  }

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#dedad0] bg-white p-12 text-center space-y-3">
        <div className="w-10 h-10 border-3 border-[#0d5c46] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-bold text-[#141e1b]">
          Loading your flashcards...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-[#dedad0] bg-white p-10 text-center max-w-md mx-auto space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-700 mx-auto" />
        <p className="text-sm font-bold text-[#141e1b]">{error}</p>
        <button
          type="button"
          onClick={loadSubjects}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0d5c46] text-white text-xs font-bold cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 1: FLASHCARDS SUBJECT OVERVIEW SCREEN (Section 5)
  // ==========================================================================
  if (!activeSubject) {
    const totalAvailable = subjects.reduce((s, c) => s + c.dueTodayCount, 0);

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="border-b border-[#dfdcd2] pb-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141e1b]">
            Flashcards
          </h1>
          <p className="text-sm text-[#5c6863] mt-1">
            Pick a subject below to review today&apos;s cards.
          </p>
        </div>

        {/* First-time only 3-step tip (Section 5) */}
        {showFirstTimeTip && (
          <div className="rounded-2xl bg-[#0b1d18] text-white p-5 border border-[#1a3b31] flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                How flashcards work
              </div>
              <p className="text-sm font-bold text-white">
                1. Read the front. 2. Tap the card to see the answer. 3. Tell us if you knew it.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissTip}
              aria-label="Dismiss tip"
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Got it</span>
            </button>
          </div>
        )}

        {totalAvailable === 0 && (
          <div className="rounded-2xl bg-white p-6 border border-[#dedad0] text-center space-y-1">
            <p className="text-sm font-bold text-[#141e1b]">
              You have reviewed all of your flashcards for today.
            </p>
            <p className="text-xs text-[#5c6863]">
              Come back tomorrow when your next cards are due.
            </p>
          </div>
        )}

        {/* One Card Per Subject */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {subjects.map((subj) => {
            const hasDue = subj.dueTodayCount > 0;
            return (
              <div
                key={subj.category}
                className="rounded-3xl bg-white p-6 border border-[#dedad0] shadow-2xs flex flex-col justify-between space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-lg font-extrabold text-[#141e1b]">
                    {subj.title}
                  </h2>
                  <p className="text-xs font-semibold text-[#5c6863]">
                    {subj.dueTodayCount}{" "}
                    {subj.dueTodayCount === 1
                      ? "card to review today"
                      : "cards to review today"}
                  </p>
                </div>

                {hasDue ? (
                  <button
                    type="button"
                    onClick={() => startSubjectSession(subj)}
                    className="w-full min-h-[46px] py-2.5 px-5 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white font-extrabold text-sm transition-colors cursor-pointer shadow-2xs"
                  >
                    Start
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[46px] py-2.5 px-5 rounded-xl bg-[#ebe9e1] text-[#7c8580] font-bold text-xs cursor-not-allowed"
                  >
                    Come back tomorrow
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 2: END OF SUBJECT SESSION (Section 5)
  // ==========================================================================
  if (sessionDone) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="rounded-3xl bg-white p-8 border border-[#dedad0] text-center space-y-5 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-[#0d5c46]/10 text-[#0d5c46] mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold text-[#141e1b]">
              Great job! Come back tomorrow for more
            </h1>
            <p className="text-xs text-[#5c6863]">
              You finished all {sessionCards.length} cards in {activeSubject.title} for today.
            </p>
          </div>
          <button
            type="button"
            onClick={returnToSubjectList}
            className="w-full min-h-[48px] py-3 px-6 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white font-extrabold text-sm cursor-pointer shadow-xs"
          >
            Study another subject
          </button>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 3: CARD STUDY SCREEN (Section 5)
  // ==========================================================================
  const currentCard = sessionCards[currentIndex];
  const totalInSession = sessionCards.length;
  const progressPct = Math.round(((currentIndex + 1) / totalInSession) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Top Bar: Back + Subject Title + "7 of 12" */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={returnToSubjectList}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-[#5c6863] hover:text-[#141e1b] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{activeSubject.title}</span>
        </button>

        <span className="text-xs font-extrabold text-[#141e1b]">
          {currentIndex + 1} of {totalInSession}
        </span>
      </div>

      {/* Thin Progress Bar */}
      <div className="w-full h-1.5 bg-[#e2dfd5] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#0d5c46] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Interactive Card: Tap (or press Space) to flip */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsFlipped((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsFlipped((prev) => !prev);
          }
        }}
        className={`min-h-[300px] sm:min-h-[340px] p-8 sm:p-10 rounded-3xl border-2 transition-all cursor-pointer select-none flex flex-col justify-between shadow-xs ${
          isFlipped
            ? "bg-[#0b1d18] border-[#1c4338] text-white"
            : "bg-white border-[#dedad0] hover:border-[#0d5c46] text-[#141e1b]"
        }`}
      >
        <div className="flex items-center justify-between text-xs">
          <span
            className={`px-3 py-1 rounded-lg font-bold ${
              isFlipped
                ? "bg-[#15342b] text-emerald-300"
                : "bg-[#0d5c46]/10 text-[#0d5c46]"
            }`}
          >
            {currentCard.topic}
          </span>
          <span
            className={`font-semibold ${
              isFlipped ? "text-[#b4cfc6]" : "text-[#5c6863]"
            }`}
          >
            {isFlipped ? "Answer" : "Tap card to see answer"}
          </span>
        </div>

        <div className="my-auto py-8 text-center space-y-4 max-w-xl mx-auto">
          {!isFlipped ? (
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
              {currentCard.front}
            </h2>
          ) : (
            <div className="space-y-3">
              <div className="text-base sm:text-lg font-bold leading-relaxed whitespace-pre-line text-white">
                {currentCard.back}
              </div>
              <p className="text-xs text-[#b4cfc6]">
                Topic: {activeSubject.title} · {currentCard.topic}
              </p>
            </div>
          )}
        </div>

        <div
          className={`pt-3 border-t text-center text-xs font-semibold ${
            isFlipped
              ? "border-[#1b3b31] text-[#b4cfc6]"
              : "border-[#ece9e0] text-[#5c6863]"
          }`}
        >
          {isFlipped
            ? "Choose one of the three buttons below"
            : "Tap anywhere on the card (or press Space) to see the answer"}
        </div>
      </div>

      {/* Three Rating Buttons: I knew it · Almost · Not yet (shown when flipped) */}
      {isFlipped && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={submittingRating}
            onClick={() => handleRate("knew_it")}
            className="min-h-[48px] py-3 px-4 rounded-2xl bg-[#0d5c46] hover:bg-[#094736] text-white font-extrabold text-sm cursor-pointer shadow-xs"
          >
            I knew it
          </button>

          <button
            type="button"
            disabled={submittingRating}
            onClick={() => handleRate("almost")}
            className="min-h-[48px] py-3 px-4 rounded-2xl border-2 border-[#dedad0] bg-white hover:border-amber-600 text-[#141e1b] font-extrabold text-sm cursor-pointer"
          >
            Almost
          </button>

          <button
            type="button"
            disabled={submittingRating}
            onClick={() => handleRate("not_yet")}
            className="min-h-[48px] py-3 px-4 rounded-2xl border-2 border-[#dedad0] bg-white hover:border-rose-700 text-[#141e1b] font-extrabold text-sm cursor-pointer"
          >
            Not yet
          </button>
        </div>
      )}
    </div>
  );
}
