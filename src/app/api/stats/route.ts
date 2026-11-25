import { NextResponse } from "next/server";
import { getRepository } from "@/repositories";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId") || "user_default";
    const repo = getRepository();

    const subjects = await repo.getSubjects();
    const attempts = await repo.getUserAttempts(userId);
    const mistakeVault = await repo.getMistakeVault(userId);
    const flashcards = await repo.getFlashcards();
    const totalQuestions = (await repo.getQuestions()).length;

    // Calculate aggregated subject stats from submitted attempts
    const submittedAttempts = attempts.filter((a) => a.status === "submitted" && a.score);

    const subjectStats = subjects.map((sub) => {
      let totalQuestionsInSub = 0;
      let totalCorrectInSub = 0;

      for (const att of submittedAttempts) {
        const subScore = att.score?.subtestScores.find((s) => s.subjectId === sub.id);
        if (subScore) {
          totalQuestionsInSub += subScore.totalItems;
          totalCorrectInSub += subScore.correctItems;
        }
      }

      const accuracy =
        totalQuestionsInSub > 0
          ? Math.round((totalCorrectInSub / totalQuestionsInSub) * 1000) / 10
          : 0;

      return {
        id: sub.id,
        name: sub.name,
        accuracy,
        totalAnswered: totalQuestionsInSub,
        passed: accuracy >= 80.0,
      };
    });

    const activeMistakes = mistakeVault.filter((m) => m.status === "active").length;
    const graduatedMistakes = mistakeVault.filter((m) => m.status === "graduated").length;

    // Overall readiness percentage
    const allAnswered = subjectStats.reduce((sum, s) => sum + s.totalAnswered, 0);
    const overallAccuracy =
      allAnswered > 0
        ? Math.round(
            (subjectStats.reduce((sum, s) => sum + (s.accuracy * s.totalAnswered) / 100, 0) /
              allAnswered) *
              1000
          ) / 10
        : 0;

    return NextResponse.json({
      overallAccuracy,
      overallPassed: overallAccuracy >= 80.0,
      totalAttempts: submittedAttempts.length,
      totalQuestionsAvailable: totalQuestions,
      activeMistakes,
      graduatedMistakes,
      totalFlashcards: flashcards.length,
      subjectStats,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
