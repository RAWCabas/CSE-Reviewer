"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Flag,
  ChevronUp,
  ChevronDown,
  Flame,
  Sparkles,
  AlertCircle,
  BookOpen,
} from "lucide-react";
import { Category, FeedKind, FeedTab } from "@/lib/schemas/schema";
import type { HydratedFeedCard } from "@/services/study-feed-service";

const SUBJECT_TABS: Array<{ id: FeedTab; label: string }> = [
  { id: "for_you", label: "For You" },
  { id: "verbal", label: "Verbal" },
  { id: "analytical", label: "Analytical" },
  { id: "numerical", label: "Numerical" },
  { id: "general_info", label: "General Information" },
];

const CATEGORY_DISPLAY: Record<
  Category,
  { label: string; bandClass: string; badgeClass: string }
> = {
  verbal: {
    label: "Verbal Ability",
    bandClass: "bg-[#0d5c46] text-white",
    badgeClass: "bg-[#0d5c46]/10 text-[#0d5c46]",
  },
  analytical: {
    label: "Analytical Ability",
    bandClass: "bg-[#123d31] text-white",
    badgeClass: "bg-[#123d31]/10 text-[#123d31]",
  },
  numerical: {
    label: "Numerical Ability",
    bandClass: "bg-amber-600 text-[#0b1d18]",
    badgeClass: "bg-amber-500/15 text-amber-800",
  },
  general_info: {
    label: "General Information",
    bandClass: "bg-[#0b1d18] text-emerald-300",
    badgeClass: "bg-[#0b1d18]/10 text-[#0b1d18]",
  },
  clerical: {
    label: "Clerical Operations",
    bandClass: "bg-teal-800 text-white",
    badgeClass: "bg-teal-800/10 text-teal-900",
  },
};

const KIND_LABELS: Record<FeedKind, string> = {
  quick_fact: "Quick fact",
  mini_quiz: "Mini quiz",
  worked_example: "Worked example",
  word_of_the_day: "Word of the day",
  memory_trick: "Memory trick",
};

export default function StudyFeedPage() {
  const router = useRouter();
  const reelContainerRef = useRef<HTMLDivElement | null>(null);
  const prefetchingRef = useRef(false);

  const [activeTab, setActiveTab] = useState<FeedTab>("for_you");
  const [viewMode, setViewMode] = useState<"feed" | "saved">("feed");
  const [cards, setCards] = useState<HydratedFeedCard[]>([]);
  const [savedCards, setSavedCards] = useState<HydratedFeedCard[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const [todayCount, setTodayCount] = useState(0);
  const [dailyGoal, setDailyGoal] = useState(15);
  const [streakDays, setStreakDays] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Per-card Mini Quiz selected option ID
  const [miniQuizAnswers, setMiniQuizAnswers] = useState<Record<string, string>>({});
  // Session streak for calm "Nice! 5 cards in a row" banner
  const [sessionCardsRow, setSessionCardsRow] = useState(0);
  const [calmBanner, setCalmBanner] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});

  const loadInitialFeed = useCallback(async (tab: FeedTab) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/feed?tab=${encodeURIComponent(tab)}&limit=10`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load your Study Feed.");
        setLoading(false);
        return;
      }

      setCards(data.cards || []);
      setSavedCards(data.savedCards || []);
      setTodayCount(data.todayCount ?? 0);
      setDailyGoal(data.dailyGoal ?? 15);
      setStreakDays(data.streakDays ?? 0);
      setIsAdmin(Boolean(data.isAdmin));
      setActiveIndex(0);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialFeed(activeTab);
  }, [activeTab, loadInitialFeed]);

  // Background batch prefetch when unseen cards in the current list are nearly used up (Section 6)
  const prefetchNextBatchIfNeeded = useCallback(
    async (nextIdx: number, currentCards: HydratedFeedCard[]) => {
      if (
        prefetchingRef.current ||
        currentCards.length === 0 ||
        nextIdx < currentCards.length - 3
      ) {
        return;
      }

      prefetchingRef.current = true;
      try {
        const excludeIds = currentCards.map((c) => c.cardId).join(",");
        const res = await fetch(
          `/api/feed?tab=${encodeURIComponent(
            activeTab
          )}&limit=8&exclude=${encodeURIComponent(excludeIds)}`
        );
        if (res.ok) {
          const data = await res.json();
          const incoming: HydratedFeedCard[] = data.cards || [];
          if (incoming.length > 0) {
            setCards((prev) => {
              const existingIds = new Set(prev.map((c) => c.cardId));
              const fresh = incoming.filter((c) => !existingIds.has(c.cardId));
              return [...prev, ...fresh];
            });
          }
        }
      } catch {
        // Silent background prefetch failure
      } finally {
        prefetchingRef.current = false;
      }
    },
    [activeTab]
  );

  const scrollToCardIndex = useCallback(
    (targetIdx: number) => {
      if (targetIdx < 0 || targetIdx >= cards.length) return;
      setActiveIndex(targetIdx);
      prefetchNextBatchIfNeeded(targetIdx, cards);

      const container = reelContainerRef.current;
      if (!container) return;
      const cardEl = container.querySelector<HTMLElement>(
        `[data-feed-index="${targetIdx}"]`
      );
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [cards, prefetchNextBatchIfNeeded]
  );

  // Laptop Arrow Keys support: ArrowDown / ArrowRight -> Next card; ArrowUp / ArrowLeft -> Previous card (Section 6)
  useEffect(() => {
    if (viewMode !== "feed" || cards.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        scrollToCardIndex(Math.min(cards.length - 1, activeIndex + 1));
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        scrollToCardIndex(Math.max(0, activeIndex - 1));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewMode, cards.length, activeIndex, scrollToCardIndex]);

  function bumpSessionRowCounter() {
    setSessionCardsRow((prev) => {
      const next = prev + 1;
      if (next > 0 && next % 5 === 0) {
        setCalmBanner(`Nice! ${next} cards in a row`);
      }
      return next;
    });
  }

  async function handleCardAction(
    card: HydratedFeedCard,
    action: "got_it" | "show_again" | "save" | "unsave",
    advanceToNext: boolean = false
  ) {
    try {
      const res = await fetch("/api/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId: card.cardId,
          action,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.todayCount === "number") setTodayCount(data.todayCount);
        if (typeof data.dailyGoal === "number") setDailyGoal(data.dailyGoal);
        if (typeof data.streakDays === "number") setStreakDays(data.streakDays);
      }
    } catch {}

    const nextSaved =
      action === "save"
        ? true
        : action === "unsave"
        ? false
        : card.saved;
    const nextState =
      action === "save"
        ? "saved"
        : action === "show_again"
        ? "again"
        : "seen";

    setCards((prev) =>
      prev.map((c) =>
        c.cardId === card.cardId
          ? { ...c, saved: nextSaved, progressState: nextState }
          : c
      )
    );

    if (action === "save") {
      setSavedCards((prev) =>
        prev.some((c) => c.cardId === card.cardId)
          ? prev
          : [{ ...card, saved: true, progressState: "saved" }, ...prev]
      );
    } else if (action === "unsave") {
      setSavedCards((prev) => prev.filter((c) => c.cardId !== card.cardId));
    }

    if (action === "got_it" || action === "show_again") {
      bumpSessionRowCounter();
    }

    if (advanceToNext && activeIndex + 1 < cards.length) {
      scrollToCardIndex(activeIndex + 1);
    }
  }

  function handleSelectMiniQuizChoice(
    card: HydratedFeedCard,
    optionId: string
  ) {
    if (!card.quiz) return;
    setMiniQuizAnswers((prev) => ({ ...prev, [card.cardId]: optionId }));

    if (optionId === card.quiz.correctOptionId) {
      bumpSessionRowCounter();
      void handleCardAction(card, "got_it", false);
    }
  }

  function handleQuizMeOnThis(card: HydratedFeedCard) {
    router.push(
      `/quiz?category=${encodeURIComponent(card.category)}&topic=${encodeURIComponent(
        card.topic
      )}`
    );
  }

  async function handleReportCard(card: HydratedFeedCard) {
    if (reportedIds[card.cardId]) return;
    setReportedIds((prev) => ({ ...prev, [card.cardId]: true }));

    try {
      await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemType: "feed_card",
          itemId: card.cardId,
          reason: "Reported from Study Feed",
        }),
      });
    } catch {}

    // Pull the reported card from the learner's active feed right away (Section 6)
    setCards((prev) => prev.filter((c) => c.cardId !== card.cardId));
    setSavedCards((prev) => prev.filter((c) => c.cardId !== card.cardId));
  }

  function renderCardBody(card: HydratedFeedCard) {
    if (card.kind === "mini_quiz" && card.quiz) {
      const chosenId = miniQuizAnswers[card.cardId];
      const isAnswered = Boolean(chosenId);
      const isCorrect = chosenId === card.quiz.correctOptionId;

      return (
        <div className="space-y-4">
          <p className="text-base sm:text-lg font-extrabold text-[#141e1b] leading-snug">
            {card.quiz.stem || card.body}
          </p>

          <div className="space-y-2.5">
            {card.quiz.options.map((opt) => {
              const isThisChosen = chosenId === opt.id;
              const isThisCorrect = opt.id === card.quiz!.correctOptionId;

              let btnStyle =
                "border-[#dedad0] bg-[#faf9f5] hover:border-[#0d5c46] text-[#141e1b]";
              if (isAnswered) {
                if (isThisCorrect) {
                  btnStyle =
                    "border-[#0d5c46] bg-[#0d5c46]/10 text-[#0d5c46] motion-safe:transition-colors";
                } else if (isThisChosen && !isThisCorrect) {
                  btnStyle =
                    "border-rose-700 bg-rose-50 text-rose-900 motion-safe:transition-colors";
                } else {
                  btnStyle = "border-[#e6e3da] bg-white text-[#7b8681]";
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectMiniQuizChoice(card, opt.id)}
                  className={`w-full min-h-[46px] p-3.5 rounded-2xl border-2 text-left text-sm font-bold flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                >
                  <span>{opt.text}</span>
                  {isAnswered && isThisCorrect && (
                    <span className="text-xs font-extrabold text-[#0d5c46] shrink-0">
                      Right answer
                    </span>
                  )}
                  {isAnswered && isThisChosen && !isThisCorrect && (
                    <span className="text-xs font-extrabold text-rose-700 shrink-0">
                      Not quite
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div
              className={`p-3.5 rounded-2xl text-xs font-semibold leading-relaxed ${
                isCorrect
                  ? "bg-[#0d5c46]/10 text-[#0b1d18] border border-[#0d5c46]/30"
                  : "bg-amber-50 text-amber-950 border border-amber-300"
              }`}
            >
              <span className="font-extrabold">
                {isCorrect ? "Nice work! " : "Why: "}
              </span>
              {card.quiz.explanation}
            </div>
          )}
        </div>
      );
    }

    if (card.kind === "worked_example") {
      const steps = card.body
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean);

      return (
        <div className="space-y-3">
          {steps.map((step, i) => (
            <div
              key={i}
              className="p-3.5 rounded-2xl bg-[#f4f3ee] border border-[#e3e0d6] text-sm font-semibold text-[#141e1b] leading-relaxed"
            >
              {step}
            </div>
          ))}
        </div>
      );
    }

    return (
      <p className="text-base sm:text-lg font-medium text-[#141e1b] leading-relaxed whitespace-pre-line">
        {card.body}
      </p>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Top Header: Title + Today Counter & Daily Goal + Streak Counter + Saved Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#dfdcd2] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141e1b]">
            Study Feed
          </h1>
          <p className="text-xs sm:text-sm text-[#5c6863] mt-0.5">
            Short study cards from your reviewer notes — scroll or use arrow keys.
          </p>
        </div>

        {/* Today counter + daily goal + streak counter (Section 6) */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3.5 py-2 rounded-xl bg-white border border-[#dedad0] text-xs font-extrabold text-[#141e1b] inline-flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#0d5c46]" />
            <span>
              Today: {todayCount} {todayCount === 1 ? "card" : "cards"}
            </span>
            <span className="text-[#5c6863] font-semibold">
              (Goal: {dailyGoal})
            </span>
          </div>

          <div className="px-3 py-2 rounded-xl bg-[#0b1d18] text-white text-xs font-extrabold inline-flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {streakDays} {streakDays === 1 ? "day" : "days"} in a row
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              setViewMode((prev) => (prev === "feed" ? "saved" : "feed"))
            }
            className={`min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              viewMode === "saved"
                ? "bg-[#0d5c46] text-white"
                : "bg-white border border-[#dedad0] text-[#141e1b] hover:border-[#0d5c46]"
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Saved ({savedCards.length})</span>
          </button>
        </div>
      </div>

      {/* Subject Tabs across the top: For You · Verbal · Analytical · Numerical · General Information */}
      {viewMode === "feed" && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {SUBJECT_TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                  isSelected
                    ? "bg-[#0d5c46] text-white shadow-2xs"
                    : "bg-white border border-[#dedad0] text-[#5c6863] hover:text-[#141e1b]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Calm optional streak message (respects reduce-motion, never blocks the card) */}
      {calmBanner && (
        <div
          role="status"
          className="rounded-2xl bg-[#0d5c46]/10 border border-[#0d5c46]/30 px-4 py-2.5 flex items-center justify-between text-xs font-extrabold text-[#0d5c46] motion-reduce:transition-none"
        >
          <span>{calmBanner}</span>
          <button
            type="button"
            onClick={() => setCalmBanner(null)}
            className="text-[11px] underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading & Error States */}
      {loading ? (
        <div className="rounded-3xl border border-[#dedad0] bg-white p-12 text-center space-y-3">
          <div className="w-10 h-10 border-3 border-[#0d5c46] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-bold text-[#141e1b]">
            Loading your Study Feed...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-[#dedad0] bg-white p-10 text-center max-w-md mx-auto space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-700 mx-auto" />
          <p className="text-sm font-bold text-[#141e1b]">{error}</p>
          <button
            type="button"
            onClick={() => loadInitialFeed(activeTab)}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0d5c46] text-white text-xs font-bold cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : viewMode === "saved" ? (
        /* SAVED LIST INSIDE THE PAGE (Section 6) */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#141e1b]">
              Saved Study Cards ({savedCards.length})
            </h2>
            <button
              type="button"
              onClick={() => setViewMode("feed")}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white border border-[#dedad0] text-xs font-bold text-[#141e1b] cursor-pointer"
            >
              Back to Study Feed
            </button>
          </div>

          {savedCards.length === 0 ? (
            <div className="rounded-3xl border border-[#dedad0] bg-white p-10 text-center space-y-2">
              <p className="text-sm font-bold text-[#141e1b]">
                You have not saved any study cards yet.
              </p>
              <p className="text-xs text-[#5c6863]">
                Tap Save on any card in your Study Feed to keep it here for quick review.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {savedCards.map((card) => {
                const catMeta = CATEGORY_DISPLAY[card.category];
                return (
                  <div
                    key={card.cardId}
                    className="rounded-3xl border border-[#dedad0] bg-white overflow-hidden shadow-2xs"
                  >
                    <div
                      className={`px-5 py-2.5 flex items-center justify-between text-xs font-extrabold ${catMeta.bandClass}`}
                    >
                      <span>
                        {catMeta.label} · {card.topic}
                      </span>
                      <span>{KIND_LABELS[card.kind]}</span>
                    </div>
                    <div className="p-6 space-y-4">
                      <h3 className="text-lg font-extrabold text-[#141e1b]">
                        {card.title}
                      </h3>
                      {renderCardBody(card)}
                      <div className="pt-3 border-t border-[#ece9e0] flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleCardAction(card, "unsave", false)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#f4f3ee] text-xs font-bold text-[#141e1b] cursor-pointer"
                        >
                          Remove from Saved
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuizMeOnThis(card)}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0d5c46] text-white text-xs font-extrabold cursor-pointer"
                        >
                          Quiz me on this
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : cards.length === 0 ? (
        /* EMPTY STATE FOR LEARNER VS ADMIN (Section 6) */
        <div className="rounded-3xl border border-[#dedad0] bg-white p-12 text-center space-y-4 shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-[#0d5c46]/10 text-[#0d5c46] mx-auto flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          {isAdmin ? (
            <div className="space-y-3">
              <p className="text-base font-extrabold text-[#141e1b]">
                Upload your first file to create cards.
              </p>
              <Link
                href="/admin"
                className="inline-flex min-h-[44px] items-center justify-center px-5 py-2.5 rounded-xl bg-[#0d5c46] text-white text-xs font-extrabold"
              >
                Open Admin Console
              </Link>
            </div>
          ) : (
            <p className="text-base font-extrabold text-[#141e1b]">
              No cards here yet. Your teacher is still adding study files.
            </p>
          )}
        </div>
      ) : (
        /* REEL-STYLE SCROLL-SNAP CARD VIEWER (Section 6) */
        <div className="space-y-3">
          {/* Laptop visible Previous / Next navigation bar */}
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-[#5c6863]">
              Card {activeIndex + 1} of {cards.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={activeIndex === 0}
                onClick={() => scrollToCardIndex(activeIndex - 1)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white border border-[#dedad0] disabled:opacity-40 text-xs font-extrabold text-[#141e1b] inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronUp className="w-4 h-4" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={activeIndex >= cards.length - 1}
                onClick={() => scrollToCardIndex(activeIndex + 1)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0d5c46] disabled:opacity-40 text-xs font-extrabold text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Next</span>
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scroll-snap container: one card fills the viewport height */}
          <div
            ref={reelContainerRef}
            onScroll={(e) => {
              const container = e.currentTarget;
              const height = container.clientHeight;
              if (height > 0) {
                const idx = Math.round(container.scrollTop / height);
                if (idx !== activeIndex && idx >= 0 && idx < cards.length) {
                  setActiveIndex(idx);
                  prefetchNextBatchIfNeeded(idx, cards);
                }
              }
            }}
            className="h-[calc(100vh-250px)] min-h-[480px] max-h-[680px] overflow-y-auto snap-y snap-mandatory space-y-6 pr-1 scroll-smooth motion-reduce:scroll-auto"
          >
            {cards.map((card, idx) => {
              const catMeta = CATEGORY_DISPLAY[card.category];

              return (
                <article
                  key={card.cardId}
                  data-feed-index={idx}
                  className="snap-start h-full min-h-[460px] rounded-3xl border-2 border-[#dedad0] bg-white shadow-xs flex flex-col justify-between overflow-hidden"
                >
                  {/* Coloured Band with Subject and Topic (Section 6) */}
                  <div
                    className={`px-6 py-3.5 flex items-center justify-between gap-2 ${catMeta.bandClass}`}
                  >
                    <div className="text-xs sm:text-sm font-extrabold tracking-wide">
                      {catMeta.label} · {card.topic}
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-black/20 text-[11px] font-bold">
                      {KIND_LABELS[card.kind]}
                    </span>
                  </div>

                  {/* Card Main Content */}
                  <div className="p-6 sm:p-8 my-auto space-y-4 overflow-y-auto">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#141e1b] tracking-tight">
                      {card.title}
                    </h2>
                    {renderCardBody(card)}
                  </div>

                  {/* Actions on Every Card: Save · Got it · Show me again later · Quiz me on this · Report a problem */}
                  <div className="px-6 py-4 bg-[#faf9f5] border-t border-[#e8e5dc] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCardAction(card, "got_it", true)}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0d5c46] hover:bg-[#094736] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Got it</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleCardAction(card, "show_again", true)
                        }
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#dedad0] hover:border-amber-600 text-[#141e1b] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>Show me again later</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleCardAction(
                            card,
                            card.saved ? "unsave" : "save",
                            false
                          )
                        }
                        className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                          card.saved
                            ? "bg-amber-500/15 border-amber-500 text-amber-900"
                            : "bg-white border-[#dedad0] text-[#141e1b] hover:border-[#0d5c46]"
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>{card.saved ? "Saved" : "Save"}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuizMeOnThis(card)}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0b1d18] hover:bg-[#16352c] text-emerald-300 text-xs font-extrabold cursor-pointer"
                      >
                        Quiz me on this
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReportCard(card)}
                        title="Report a problem"
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-white border border-[#dedad0] hover:border-rose-700 text-[#5c6863] hover:text-rose-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Report a problem</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
