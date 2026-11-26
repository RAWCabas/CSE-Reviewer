import { getRepository } from "@/repositories";
import {
  QuizType,
  QuizAttempt,
  ShuffledQuestion,
  ScoreSummary,
  SubtestScore,
} from "@/lib/schemas/quiz";
import { Question, Option } from "@/lib/schemas/content";

function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class QuizEngineService {
  private repo = getRepository();

  async createAttempt(options: {
    userId: string;
    quizType: QuizType;
    level: "professional" | "subprofessional";
    topicId?: string;
    subjectId?: string;
  }): Promise<QuizAttempt> {
    const { userId, quizType, level, topicId, subjectId } = options;

    let selectedQuestions: Question[] = [];
    let timeLimitSeconds: number | null = null;

    if (subjectId) {
      const pool = await this.repo.getQuestions({ subjectId, level });
      selectedQuestions = shuffleArray(pool).slice(0, 10);
      timeLimitSeconds = selectedQuestions.length * 67;
    } else if (quizType === "topic_drill" && topicId) {
      const pool = await this.repo.getQuestions({ topicId, level });
      selectedQuestions = shuffleArray(pool).slice(0, 15);
      timeLimitSeconds = 15 * 67; // 15 items * 67s ≈ 1005s (~16.7 mins)
    } else if (quizType === "mistake_review") {
      const activeMistakes = await this.repo.getMistakeVault(userId, { status: "active" });
      const mistakeQuestionIds = activeMistakes.map((m) => m.questionId);
      const pool: Question[] = [];
      for (const id of mistakeQuestionIds) {
        const q = await this.repo.getQuestionById(id);
        if (q) pool.push(q);
      }
      selectedQuestions = shuffleArray(pool).slice(0, 20);
      timeLimitSeconds = null; // untimed review
    } else if (quizType === "sprint") {
      // 10-Item Quickie Sprint
      // 4 Verbal, 2 Analytical, 3 Numerical, 1 Gen Info
      const verbal = shuffleArray(await this.repo.getQuestions({ subjectId: "verbal", level })).slice(0, 4);
      const analytical = shuffleArray(
        await this.repo.getQuestions({
          subjectId: level === "subprofessional" ? "clerical" : "analytical",
          level,
        })
      ).slice(0, 2);
      const numerical = shuffleArray(await this.repo.getQuestions({ subjectId: "numerical", level })).slice(0, 3);
      const genInfo = shuffleArray(await this.repo.getQuestions({ subjectId: "gen_info", level })).slice(0, 1);

      selectedQuestions = [...verbal, ...analytical, ...numerical, ...genInfo];
      if (selectedQuestions.length < 10) {
        // Fallback fill if any subject is small
        const allPool = shuffleArray(await this.repo.getQuestions({ level }));
        const existingIds = new Set(selectedQuestions.map((q) => q.id));
        for (const q of allPool) {
          if (!existingIds.has(q.id)) {
            selectedQuestions.push(q);
            if (selectedQuestions.length >= 10) break;
          }
        }
      }
      timeLimitSeconds = 10 * 75; // 750 seconds (12.5 mins)
    } else if (quizType === "mini_mock") {
      // 50-Item Mini-Mock
      // Proportions: Verbal 18 (36%), Analytical 13 (26%), Numerical 13 (26%), Gen Info 6 (12%)
      const verbal = shuffleArray(await this.repo.getQuestions({ subjectId: "verbal", level })).slice(0, 18);
      const analytical = shuffleArray(
        await this.repo.getQuestions({
          subjectId: level === "subprofessional" ? "clerical" : "analytical",
          level,
        })
      ).slice(0, 13);
      const numerical = shuffleArray(await this.repo.getQuestions({ subjectId: "numerical", level })).slice(0, 13);
      const genInfo = shuffleArray(await this.repo.getQuestions({ subjectId: "gen_info", level })).slice(0, 6);

      selectedQuestions = [...verbal, ...analytical, ...numerical, ...genInfo];
      if (selectedQuestions.length < 50) {
        const allPool = shuffleArray(await this.repo.getQuestions({ level }));
        const existingIds = new Set(selectedQuestions.map((q) => q.id));
        for (const q of allPool) {
          if (!existingIds.has(q.id)) {
            selectedQuestions.push(q);
            if (selectedQuestions.length >= 50) break;
          }
        }
      }
      timeLimitSeconds = 3600; // 60 mins
    } else {
      // Full mock or generic
      const allPool = shuffleArray(await this.repo.getQuestions({ level }));
      selectedQuestions = allPool.slice(0, level === "subprofessional" ? 165 : 170);
      timeLimitSeconds = level === "subprofessional" ? 160 * 60 : 190 * 60;
    }

    // Freeze question order and shuffle option display sequence
    const shuffledQuestions: ShuffledQuestion[] = selectedQuestions.map((q) => ({
      questionId: q.id,
      subjectId: q.subjectId,
      topicId: q.topicId,
      passageId: q.passageId,
      text: q.text,
      options: shuffleArray(q.options),
      explanation: q.explanation,
      trapExplanation: q.trapExplanation,
    }));

    const attempt: QuizAttempt = {
      id: "att_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      userId,
      quizType,
      level,
      timeLimitSeconds,
      status: "in_progress",
      startedAt: new Date().toISOString(),
      questions: shuffledQuestions,
      answers: {},
      flaggedQuestionIds: [],
      eliminatedOptionIds: {},
    };

    return await this.repo.saveQuizAttempt(attempt);
  }

  async gradeAttempt(
    attemptId: string,
    answers: Record<string, string | null>,
    timeSpentSeconds: number
  ): Promise<QuizAttempt> {
    const attempt = await this.repo.getQuizAttempt(attemptId);
    if (!attempt) throw new Error("Attempt not found");

    let totalCorrect = 0;
    const subjects = await this.repo.getSubjects();
    const subtestMap: Record<
      string,
      { subjectId: string; subjectName: string; totalItems: number; correctItems: number }
    > = {};

    for (const sq of attempt.questions) {
      const q = await this.repo.getQuestionById(sq.questionId);
      if (!q) continue;

      if (!subtestMap[q.subjectId]) {
        const subj = subjects.find((s) => s.id === q.subjectId);
        subtestMap[q.subjectId] = {
          subjectId: q.subjectId,
          subjectName: subj?.name || q.subjectId,
          totalItems: 0,
          correctItems: 0,
        };
      }

      subtestMap[q.subjectId].totalItems += 1;
      const chosenOptionId = answers[q.id];
      const isCorrect = chosenOptionId === q.correctOptionId;

      if (isCorrect) {
        totalCorrect += 1;
        subtestMap[q.subjectId].correctItems += 1;
      }

      // Record mistake or graduate in vault
      const activeVault = await this.repo.getMistakeVault(attempt.userId);
      const existingMistake = activeVault.find((m) => m.questionId === q.id);

      if (!isCorrect) {
        // Add or increment in mistake vault
        await this.repo.recordMistake({
          id: existingMistake?.id || "mis_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
          userId: attempt.userId,
          questionId: q.id,
          topicId: q.topicId,
          subjectId: q.subjectId,
          failureCount: existingMistake ? existingMistake.failureCount + 1 : 1,
          consecutiveCorrect: 0,
          status: "active",
          lastAttemptedAt: new Date().toISOString(),
        });
      } else if (existingMistake && existingMistake.status === "active") {
        // Consecutive correct increment
        const nextCorrect = existingMistake.consecutiveCorrect + 1;
        await this.repo.updateMistake({
          ...existingMistake,
          consecutiveCorrect: nextCorrect,
          status: nextCorrect >= 2 ? "graduated" : "active",
          lastAttemptedAt: new Date().toISOString(),
        });
      }
    }

    const totalItems = attempt.questions.length;
    const percentage = totalItems > 0 ? (totalCorrect / totalItems) * 100 : 0;
    const passed = percentage >= 80.0;

    const subtestScores: SubtestScore[] = Object.values(subtestMap).map((s) => ({
      subjectId: s.subjectId,
      subjectName: s.subjectName,
      totalItems: s.totalItems,
      correctItems: s.correctItems,
      percentage: s.totalItems > 0 ? (s.correctItems / s.totalItems) * 100 : 0,
      passed: s.totalItems > 0 ? (s.correctItems / s.totalItems) * 100 >= 80.0 : false,
    }));

    const score: ScoreSummary = {
      totalItems,
      correctItems: totalCorrect,
      percentage: Math.round(percentage * 10) / 10,
      passed,
      timeSpentSeconds,
      subtestScores,
    };

    const updatedAttempt: QuizAttempt = {
      ...attempt,
      answers,
      status: "submitted",
      submittedAt: new Date().toISOString(),
      score,
    };

    return await this.repo.saveQuizAttempt(updatedAttempt);
  }
}

export const quizEngine = new QuizEngineService();
