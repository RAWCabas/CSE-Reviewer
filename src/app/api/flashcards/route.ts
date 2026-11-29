import { NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/auth/jwt";
import { flashcardService } from "@/services/flashcard-service";
import { cseDataService } from "@/services/data-service";
import { toErrorResponse } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    const userId = session ? session.userId : "user_default";
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");

    if (category) {
      const cards = await flashcardService.getTodayQueueForCategory(
        userId,
        category
      );
      return NextResponse.json({ cards });
    }

    const subjects = await flashcardService.getSubjectsFlashcardOverview(
      userId
    );
    return NextResponse.json({ subjects });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    const userId = session ? session.userId : "user_default";
    const body = (await req.json()) as Record<string, unknown>;

    if (typeof body.rating === "string") {
      const progress = await flashcardService.rateCard(userId, body);
      return NextResponse.json({ progress });
    }

    // Legacy compatibility if box number was sent directly
    await cseDataService.recordFlashcardReview({
      userId,
      cardId: body.cardId,
      box: body.box,
    });
    return NextResponse.json({ success: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
