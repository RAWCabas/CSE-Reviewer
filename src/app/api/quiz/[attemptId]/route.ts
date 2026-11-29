import { NextResponse } from "next/server";
import { quizEngine } from "@/services/quiz-engine";
import { getVerifiedSession } from "@/lib/auth/jwt";
import { AppError, toErrorResponse } from "@/lib/errors";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;
    const session = await getVerifiedSession(req);
    const userId = session ? session.userId : undefined;
    const attempt = await quizEngine.getAttemptById(attemptId, userId);
    if (!attempt) {
      throw AppError.notFound("Exam attempt not found.");
    }
    if (session && attempt.userId !== session.userId) {
      throw AppError.notFound("Exam attempt not found.");
    }
    return NextResponse.json(attempt);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;
    const session = await getVerifiedSession(req);
    const userId = session ? session.userId : "user_default";
    const existing = await quizEngine.getAttemptById(attemptId, userId);
    if (!existing || (session && existing.userId !== session.userId)) {
      throw AppError.notFound("Exam attempt not found.");
    }

    const body: unknown = await req.json();
    const updated = await quizEngine.saveAnswer(
      existing.userId,
      attemptId,
      body
    );
    return NextResponse.json(updated);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;
    const session = await getVerifiedSession(req);
    const existing = await quizEngine.getAttemptById(
      attemptId,
      session?.userId
    );
    if (!existing) {
      throw AppError.notFound("Exam attempt not found.");
    }
    if (session && existing.userId !== session.userId) {
      throw AppError.notFound("Exam attempt not found.");
    }

    const body = await req.json().catch(() => ({}));
    const { answers, reason } = body;

    const gradedAttempt = await quizEngine.finishExam(
      existing.userId,
      attemptId,
      {
        reason: reason === "time_up" ? "time_up" : "manual",
        answersOverride: answers,
      }
    );
    return NextResponse.json(gradedAttempt);
  } catch (err) {
    return toErrorResponse(err);
  }
}
