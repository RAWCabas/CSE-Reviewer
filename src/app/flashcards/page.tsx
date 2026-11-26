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
      <div className="rounded-3xl border border-[#dedad0] bg-white p-12 flex flex-col items-center justify-center min-h-[45vh] text-center space-y-3">
        <div className="w-10 h-10 border-3 border-[#0d5c46] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-[#5c6863]">Loading Active Recall Index Decks...</p>
      </div>
    );
  }

  const currentCard = filteredCards[currentIndex];
  const currentBox = currentCard ? boxMap[currentCard.id] || 1 : 1;

  return (
    <div className="space-y-6">
      {/* Top Workspace Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#dfdcd2] pb-5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#0d5c46] mb-1">
            Leitner Spaced Repetition • Active Recall System
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141e1b]">
            Flashcard Flip Decks
          </h1>
        </div>

        <Link
          href="/reviewer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#d5d1c5] bg-white hover:bg-[#ebe9e1] text-[#141e1b] font-bold text-xs transition-colors self-start sm:self-auto"
        >
          <BookOpen className="w-3.5 h-3.5 text-[#0d5c46]" />
          <span>Open Syllabus Codex</span>
        </Link>
      </div>

      {/* 3-Box Leitner Pipeline Telemetry */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#dedad0] bg-white p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Box 1 • Daily Queue
            </span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">{box1Count}</div>
          <p className="text-[11px] text-[#5c6863]">High-frequency repetition</p>
        </div>

        <div className="rounded-2xl border border-[#dedad0] bg-white p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
              Box 2 • Familiar
            </span>
            <Layers className="w-4 h-4 text-teal-700" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">{box2Count}</div>
          <p className="text-[11px] text-[#5c6863]">2-day reinforcement cycle</p>
        </div>

        <div className="rounded-2xl border border-[#dedad0] bg-white p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d5c46]">
              Box 3 • Mastered
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#0d5c46]" />
          </div>
          <div className="text-2xl font-black text-[#141e1b]">{box3Count}</div>
          <p className="text-[11px] text-[#5c6863]">Long-term statutory memory</p>
        </div>
      </div>

      {/* Deck Category Filter Bar */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#e8e6de] border border-[#d8d5c9] overflow-x-auto text-xs font-bold">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => {
              setActiveCategory(cat);
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className={`px-3.5 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              activeCategory === cat
                ? "bg-[#0b1d18] text-white shadow-2xs"
                : "text-[#5c6863] hover:text-[#141e1b]"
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

      {/* Tactile Index Card Stage */}
      {currentCard ? (
        <div className="max-w-3xl mx-auto space-y-4">
          <div
            onClick={() => setIsFlipped(!isFlipped)}
            className={`group relative min-h-[300px] sm:min-h-[340px] p-8 sm:p-10 rounded-3xl border-2 transition-all cursor-pointer select-none flex flex-col justify-between shadow-sm ${
              isFlipped
                ? "bg-[#0b1d18] border-[#1c4338] text-white"
                : "bg-white border-[#dedad0] hover:border-[#0d5c46] text-[#141e1b]"
            }`}
          >
            {/* Top Meta Ribbon */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-lg font-bold ${
                    isFlipped
                      ? "bg-[#15342b] text-emerald-300 border border-emerald-500/30"
                      : "bg-[#0d5c46]/10 text-[#0d5c46]"
                  }`}
                >
                  {currentCard.category}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                    isFlipped
                      ? "bg-white/10 text-amber-300"
                      : "bg-[#f4f3ee] text-[#5c6863] border border-[#e2dfd5]"
                  }`}
                >
                  Leitner Box {currentBox}
                </span>
              </div>

              <span
                className={`font-bold ${
                  isFlipped ? "text-[#8ab0a3]" : "text-[#5c6863]"
                }`}
              >
                Card {currentIndex + 1} of {filteredCards.length}
              </span>
            </div>

            {/* Center Prompt / Answer */}
            <div className="my-auto py-8 text-center space-y-4 max-w-xl mx-auto">
              <div
                className={`text-[11px] font-bold uppercase tracking-widest ${
                  isFlipped ? "text-emerald-400" : "text-[#0d5c46]"
                }`}
              >
                {isFlipped ? "Verified Answer & Rule" : "Active Recall Prompt"}
              </div>

              {!isFlipped ? (
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
                  {currentCard.front}
                </h2>
              ) : (
                <div className="space-y-4">
                  <div className="text-base sm:text-lg font-medium leading-relaxed whitespace-pre-line text-[#e6f0ec]">
                    {currentCard.back}
                  </div>
                  {currentCard.mnemonic && (
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Mnemonic Anchor: {currentCard.mnemonic}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Flip Bar */}
            <div
              className={`pt-4 border-t flex items-center justify-between text-xs ${
                isFlipped
                  ? "border-[#1b3b31] text-[#8ab0a3]"
                  : "border-[#ece9e0] text-[#5c6863]"
              }`}
            >
              <span className="inline-flex items-center gap-1.5 font-bold">
                <RotateCw className="w-3.5 h-3.5" />
                <span>
                  {isFlipped
                    ? "Tap card to flip back to prompt"
                    : "Tap card to reveal answer & mnemonic"}
                </span>
              </span>

              <div
                className="flex items-center gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => {
                    setIsFlipped(false);
                    setCurrentIndex((prev) =>
                      prev === 0 ? filteredCards.length - 1 : prev - 1
                    );
                  }}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    isFlipped
                      ? "border-[#234b3f] hover:bg-[#15342b] text-white"
                      : "border-[#dedad0] hover:bg-[#f4f3ee] text-[#141e1b]"
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setIsFlipped(false);
                    setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
                  }}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    isFlipped
                      ? "border-[#234b3f] hover:bg-[#15342b] text-white"
                      : "border-[#dedad0] hover:bg-[#f4f3ee] text-[#141e1b]"
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 3-Tier Leitner Rating Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => handleRateCard(1)}
              className="p-4 rounded-2xl border border-[#dedad0] bg-white hover:border-amber-600/50 text-left transition-all cursor-pointer flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-extrabold text-[#141e1b]">Review Again</div>
                <div className="text-[11px] text-[#5c6863]">Return to Box 1 (Daily)</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-900 text-[10px] font-extrabold">
                Box 1
              </span>
            </button>

            <button
              onClick={() => handleRateCard(2)}
              className="p-4 rounded-2xl border border-[#dedad0] bg-white hover:border-teal-700/50 text-left transition-all cursor-pointer flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-extrabold text-[#141e1b]">Good Recall</div>
                <div className="text-[11px] text-[#5c6863]">Promote to Box 2 (2d)</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-teal-900/10 text-teal-900 text-[10px] font-extrabold">
                Box 2
              </span>
            </button>

            <button
              onClick={() => handleRateCard(3)}
              className="p-4 rounded-2xl bg-[#0d5c46] hover:bg-[#094736] text-white text-left transition-all cursor-pointer flex items-center justify-between shadow-xs"
            >
              <div>
                <div className="text-xs font-extrabold">Mastered Concept</div>
                <div className="text-[11px] text-emerald-200">Lock in Box 3</div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-amber-300" />
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-[#dedad0] bg-white p-12 text-center">
          <p className="text-xs text-[#5c6863]">No cards in this deck.</p>
        </div>
      )}
    </div>
  );
}
