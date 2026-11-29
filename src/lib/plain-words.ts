/**
 * Pure timer helper (Section 4.3 & Section 13):
 * Always computes remaining seconds from `endsAt - now`.
 * Moving between questions or reloading never resets or alters the clock.
 */
export function computeRemainingSeconds(
  endsAtIso: string,
  nowMs: number = Date.now()
): number {
  const endsAtMs = Date.parse(endsAtIso);
  if (!Number.isFinite(endsAtMs)) return 0;
  return Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000));
}

/**
 * Plain-words subject performance label (Section 2):
 * Every subject shows a word as well as a percent:
 * On track (>=80%), Getting there (60-79%), Needs practice (<60%), Not started (0 items).
 */
export function getPlainProgressLabel(
  percent: number,
  totalItems: number
): "On track" | "Getting there" | "Needs practice" | "Not started" {
  if (totalItems <= 0) return "Not started";
  if (percent >= 80) return "On track";
  if (percent >= 60) return "Getting there";
  return "Needs practice";
}

export interface DashboardSubjectStat {
  id: string;
  name: string;
  accuracy: number;
  totalAnswered: number;
  passed: boolean;
}

/**
 * Pure recommendation helper for the "What should I do today?" card (Section 4.1):
 * - If no exam yet -> "Take your first practice exam"
 * - If the Mistake Vault has questions -> "Fix your mistakes"
 * - Otherwise -> "Practice your weakest subject"
 */
export function chooseTodayAction(input: {
  totalAttempts: number;
  activeMistakes: number;
  subjectStats: DashboardSubjectStat[];
}): {
  buttonText:
    | "Take your first practice exam"
    | "Fix your mistakes"
    | "Practice your weakest subject";
  description: string;
  href: string;
} {
  if (input.totalAttempts === 0) {
    return {
      buttonText: "Take your first practice exam",
      description:
        "Start with a 10-question practice exam to see where you stand right now.",
      href: "/quiz",
    };
  }

  if (input.activeMistakes > 0) {
    return {
      buttonText: "Fix your mistakes",
      description: `You have ${input.activeMistakes} ${
        input.activeMistakes === 1 ? "question" : "questions"
      } waiting in your Mistake Vault. Answer them right twice in a row to clear them.`,
      href: "/vault",
    };
  }

  const sorted = [...input.subjectStats].sort((a, b) => {
    if (a.totalAnswered === 0 && b.totalAnswered > 0) return -1;
    if (b.totalAnswered === 0 && a.totalAnswered > 0) return 1;
    return a.accuracy - b.accuracy;
  });
  const weakest = sorted[0];
  const categoryParam =
    weakest?.id === "gen_info" ? "general_info" : weakest?.id || "verbal";

  return {
    buttonText: "Practice your weakest subject",
    description: weakest
      ? `Focus on ${weakest.name} next to bring your score above the 80% passing mark.`
      : "Take a short practice exam on your weakest subject to keep improving.",
    href: `/quiz?category=${encodeURIComponent(categoryParam)}`,
  };
}
