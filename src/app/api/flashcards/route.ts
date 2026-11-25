import { NextResponse } from "next/server";
import { getRepository } from "@/repositories";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const repo = getRepository();

    const flashcards = await repo.getFlashcards();
    const result = category ? flashcards.filter((f) => f.category === category) : flashcards;

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { cardId, box, userId = "user_default" } = body;
    const repo = getRepository();

    await repo.updateFlashcardProgress({
      id: "fcp_" + cardId + "_" + userId,
      userId,
      cardId,
      box: Math.max(1, Math.min(3, box)),
      timesReviewed: 1,
      lastReviewedAt: new Date().toISOString(),
      nextReviewDate: new Date(Date.now() + (box === 3 ? 7 : box === 2 ? 2 : 1) * 86400000).toISOString(),
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
