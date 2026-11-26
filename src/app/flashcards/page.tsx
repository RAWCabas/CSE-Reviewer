"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  RotateCw,
  CheckCircle2,
  Clock,
  Layers,
  BookOpen,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Flashcard } from "@/lib/schemas/content";

export default function FlashcardsPage() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [boxMap, setBoxMap] = useState<Record<string, number>>({});

  useEffect(() => {
    fetch("/api/flashcards")
      .then((res) => res.json())
      .then((data: Flashcard[]) => {
        setCards(data);
        const initialBoxes: Record<string, number> = {};
        data.forEach((c) => {
          initialBoxes[c.id] = c.box || 1;
        });
        setBoxMap(initialBoxes);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load flashcards:", err);
        setLoading(false);
      });
  }, []);

  const filteredCards =
    activeCategory === "All"
      ? cards
      : cards.filter((c) => c.category === activeCategory);

  const categories = ["All", ...Array.from(new Set(cards.map((c) => c.category)))];

  const box1Count = Object.values(boxMap).filter((b) => b === 1).length;
  const box2Count = Object.values(boxMap).filter((b) => b === 2).length;
  const box3Count = Object.values(boxMap).filter((b) => b === 3).length;

  const handleRateCard = (targetBox: number) => {
    if (!filteredCards.length) return;
    const currentCard = filteredCards[currentIndex];

    setBoxMap((prev) => ({ ...prev, [currentCard.id]: targetBox }));

    fetch("/api/flashcards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cardId: currentCard.id,
        box: targetBox,
      }),
    }).catch(console.error);

    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
  };

  if (loading) {
    return (
      <div className="p-12 rounded-2xl border bg-card flex flex-col items-center justify-center min-h-[45vh] text-center space-y-3">
        <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-muted-foreground">Loading Active Recall Flashcard Decks...</p>
      </div>
    );
  }

  const currentCard = filteredCards[currentIndex];
  const currentBox = currentCard ? boxMap[currentCard.id] || 1 : 1;

  return (
    <div className="space-y-6">
      {/* Executive Header Card - Fitme Style */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-card border shadow-2xs">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Leitner Spaced Repetition</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Active Recall Flashcard Studio
          </h1>
          <p className="text-sm text-muted-foreground">
            Drill high-frequency Republic Act 6713 norms, 1987 Constitution provisions, vocabulary roots, and math formulas.
          </p>
        </div>

        <Link
          href="/reviewer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border bg-background hover:bg-muted text-foreground font-semibold text-sm transition-colors self-start sm:self-auto shrink-0"
        >
          <BookOpen className="w-4 h-4 text-primary" />
          <span>View Syllabus Notes</span>
        </Link>
      </div>

      {/* 3-Box Leitner Status Metrics */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Box 1 • Daily</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-foreground">{box1Count}</div>
          <p className="text-[11px] text-muted-foreground">New & high-priority review</p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Box 2 • Familiar</span>
            <Layers className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-bold text-foreground">{box2Count}</div>
          <p className="text-[11px] text-muted-foreground">Reviewed every 2 days</p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase tracking-wider">Box 3 • Mastered</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-foreground">{box3Count}</div>
          <p className="text-[11px] text-muted-foreground">Long-term memory retention</p>
        </div>
      </div>

      {/* Category Filter Tabs (Fitme Pill Bar) */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-card border overflow-x-auto text-xs font-semibold">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => {
              setActiveCategory(cat);
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeCategory === cat
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {cat} (
            {cat === "All"
              ? cards.length
              : cards.filter((c) => c.category === cat).length}
            )
          </button>
        ))}
      </div>

      {/* Main Flashcard Interactive Workspace */}
      {currentCard ? (
        <div className="max-w-3xl mx-auto space-y-4">
          <div
            onClick={() => setIsFlipped(!isFlipped)}
            className="group relative min-h-[280px] sm:min-h-[320px] p-6 sm:p-10 rounded-2xl border bg-card hover:border-primary/50 shadow-2xs hover:shadow-md transition-all cursor-pointer select-none flex flex-col justify-between"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-semibold">
                  {currentCard.category}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md font-semibold border text-[11px] ${
                    currentBox === 3
                      ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                      : currentBox === 2
                      ? "bg-primary/10 text-primary border-primary/20"
                      : "bg-muted text-muted-foreground border-border"
                  }`}
                >
                  Leitner Box {currentBox}
                </span>
              </div>

              <span className="text-muted-foreground font-semibold">
                Card {currentIndex + 1} of {filteredCards.length}
              </span>
            </div>

            {/* Center Prompt / Answer */}
            <div className="my-auto py-8 text-center space-y-4 max-w-xl mx-auto">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {isFlipped ? "Verified Answer & Rule" : "Concept Prompt"}
              </div>

              {!isFlipped ? (
                <h2 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight leading-snug">
                  {currentCard.front}
                </h2>
              ) : (
                <div className="space-y-4">
                  <div className="text-base sm:text-lg font-medium text-foreground leading-relaxed whitespace-pre-line">
                    {currentCard.back}
                  </div>
                  {currentCard.mnemonic && (
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Memory Anchor: {currentCard.mnemonic}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Flip Hint */}
            <div className="pt-3 border-t flex items-center justify-between text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium group-hover:text-primary transition-colors">
                <RotateCw className="w-3.5 h-3.5" />
                <span>{isFlipped ? "Click card to view prompt" : "Click card to reveal answer"}</span>
              </span>

              <div
                className="flex items-center gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => {
                    setIsFlipped(false);
                    setCurrentIndex((prev) =>
                      prev === 0 ? filteredCards.length - 1 : prev - 1
                    );
                  }}
                  className="p-1.5 rounded-lg border hover:bg-muted text-foreground cursor-pointer"
                  title="Previous card"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setIsFlipped(false);
                    setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
                  }}
                  className="p-1.5 rounded-lg border hover:bg-muted text-foreground cursor-pointer"
                  title="Next card"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Spaced Repetition Rating Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => handleRateCard(1)}
              className="p-3.5 rounded-xl border bg-card hover:bg-amber-500/5 hover:border-amber-500/40 text-left transition-all cursor-pointer flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-foreground">Review Again</div>
                <div className="text-[11px] text-muted-foreground">Keep in Box 1 (Daily)</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 text-[10px] font-bold">
                Box 1
              </span>
            </button>

            <button
              onClick={() => handleRateCard(2)}
              className="p-3.5 rounded-xl border bg-card hover:bg-primary/5 hover:border-primary/40 text-left transition-all cursor-pointer flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-foreground">Good Recall</div>
                <div className="text-[11px] text-muted-foreground">Move to Box 2 (2 Days)</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold">
                Box 2
              </span>
            </button>

            <button
              onClick={() => handleRateCard(3)}
              className="p-3.5 rounded-xl border bg-primary text-primary-foreground hover:bg-primary/90 text-left transition-all cursor-pointer flex items-center justify-between shadow-2xs"
            >
              <div>
                <div className="text-xs font-bold">Mastered Concept</div>
                <div className="text-[11px] text-primary-foreground/80">Promote to Box 3</div>
              </div>
              <CheckCircle2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="p-12 rounded-2xl border bg-card text-center">
          <p className="text-xs text-muted-foreground">No flashcards found in this category.</p>
        </div>
      )}
    </div>
  );
}
