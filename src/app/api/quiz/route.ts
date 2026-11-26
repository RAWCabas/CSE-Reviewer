import { NextResponse } from "next/server";
import { quizEngine } from "@/services/quiz-engine";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      quizType = "sprint",
      level = "professional",
      topicId,
      subjectId,
      userId = "user_default",
    } = body;

    const attempt = await quizEngine.createAttempt({
      userId,
      quizType,
      level,
      topicId,
      subjectId,
    });

    return NextResponse.json(attempt);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
