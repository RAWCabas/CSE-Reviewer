import { NextResponse } from "next/server";
import { quizEngine } from "@/services/quiz-engine";
import { getVerifiedSession } from "@/lib/auth/jwt";
import { toErrorResponse } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    const userId = session ? session.userId : "user_default";
    const state = await quizEngine.getExamChooserState(userId);
    return NextResponse.json(state);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    const body = await req.json();
    const {
      mode,
      track,
      category,
      quizType,
      level,
      topicId,
      subjectId,
    } = body;

    // Scope strictly by verified token sub; never trust a userId from the request body
    const userId = session ? session.userId : "user_default";

    const attempt = await quizEngine.createAttempt({
      userId,
      mode,
      track,
      category,
      quizType,
      level,
      topicId,
      subjectId,
    });

    return NextResponse.json(attempt);
  } catch (err) {
    return toErrorResponse(err);
  }
}
