"use client";

import { useEffect, useState } from "react";
import {
  Layers,
  RotateCw,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
  Filter,
} from "lucide-react";
import { Flashcard } from "@/lib/schemas/content";

export default function FlashcardsPage() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("All");

  useEffect(() => {
    fetch("/api/flashcards")
      .then((res) => res.json())
      .then((data) => {
        setCards(data);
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

  const handleNext = (mastered: boolean) => {
    if (!filteredCards.length) return;
    const currentCard = filteredCards[currentIndex];

    // Post review progress
    fetch("/api/flashcards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cardId: currentCard.id,
        box: mastered ? 3 : 1,
      }),
    }).catch(console.error);

    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
    }, 150);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs text-slate-500">Loading Active Recall Decks...</p>
      </div>
    );
  }

  const currentCard = filteredCards[currentIndex];

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-1">
        <div className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
          <Layers className="w-3.5 h-3.5" /> 2-Minute Active Recall Drill
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Flashcard Flip Drills
        </h1>
        <p className="text-xs text-slate-500">
          Tap the card to reveal the answer. Swipe or choose your recall status.
        </p>
      </div>

      {/* Category Pills */}
      <div className="flex items-center justify-center gap-1.5 flex-wrap">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => {
              setActiveCategory(cat);
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className={`text-xs px-3 py-1 rounded-full font-semibold transition-colors ${
              activeCategory === cat
                ? "bg-indigo-600 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 3D Flashcard */}
      {currentCard ? (
        <div className="space-y-4">
          <div
            onClick={() => setIsFlipped(!isFlipped)}
            className="cursor-pointer select-none perspective-1000 min-h-[280px] sm:min-h-[300px]"
          >
            <div
              className={`relative w-full h-full min-h-[280px] sm:min-h-[300px] rounded-3xl p-8 border-2 transition-transform duration-500 transform-style-preserve-3d flex flex-col justify-between text-center shadow-lg ${
                isFlipped
                  ? "bg-gradient-to-br from-indigo-900 to-slate-900 border-indigo-500 text-white"
                  : "bg-white border-indigo-200 text-slate-900 hover:border-indigo-400"
              }`}
            >
              {/* Card Meta Header */}
              <div className="flex items-center justify-between text-xs font-bold text-indigo-400">
                <span className="uppercase tracking-wider">{currentCard.category}</span>
                <span>
                  Card {currentIndex + 1} of {filteredCards.length}
                </span>
              </div>

              {/* Card Content (Front vs Back) */}
              <div className="py-6 flex flex-col items-center justify-center space-y-3">
                {!isFlipped ? (
                  <>
                    <h3 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                      {currentCard.front}
                    </h3>
                    <p className="text-xs text-indigo-600 font-semibold flex items-center gap-1 mt-2">
                      <RotateCw className="w-3.5 h-3.5" /> Tap to Flip
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-sm sm:text-base font-medium leading-relaxed whitespace-pre-line text-indigo-50">
                      {currentCard.back}
                    </div>
                    {currentCard.mnemonic && (
                      <div className="text-xs bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 mt-2">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        Memory Trick: {currentCard.mnemonic}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Card Footer */}
              <div className="text-[11px] text-slate-400">
                {isFlipped ? "How well did you know this?" : "Tap anywhere on the card"}
              </div>
            </div>
          </div>

          {/* Action Buttons: Review Again vs Mastered */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={() => handleNext(false)}
              className="bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 font-bold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <XCircle className="w-4 h-4 text-rose-500" /> Review Again
            </button>
            <button
              onClick={() => handleNext(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Mastered (Box 3)
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center">
          <p className="text-xs text-slate-500">No flashcards in this category.</p>
        </div>
      )}
    </div>
  );
}
