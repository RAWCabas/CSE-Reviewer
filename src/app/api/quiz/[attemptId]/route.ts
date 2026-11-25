import { NextResponse } from "next/server";
import { getRepository } from "@/repositories";
import { quizEngine } from "@/services/quiz-engine";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;
    const repo = getRepository();
    const attempt = await repo.getQuizAttempt(attemptId);
    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }
    return NextResponse.json(attempt);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;
    const body = await req.json();
    const { answers, timeSpentSeconds = 0 } = body;

    const gradedAttempt = await quizEngine.gradeAttempt(attemptId, answers, timeSpentSeconds);
    return NextResponse.json(gradedAttempt);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
