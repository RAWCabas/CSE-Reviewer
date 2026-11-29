import { NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/auth/jwt";
import { studyFeedService } from "@/services/study-feed-service";
import { toErrorResponse } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    const userId = session ? session.userId : "user_default";
    const { searchParams } = new URL(req.url);

    const tab = searchParams.get("tab") || "for_you";
    const limitParam = Number(searchParams.get("limit") || "10");
    const excludeParam = searchParams.get("exclude") || "";
    const excludeCardIds = excludeParam
      ? excludeParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const result = await studyFeedService.getFeedBatch(userId, {
      tab,
      limit: Number.isFinite(limitParam) ? limitParam : 10,
      excludeCardIds,
    });

    return NextResponse.json({
      ...result,
      isAdmin: Boolean(session?.isAdmin),
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    const userId = session ? session.userId : "user_default";
    const body: unknown = await req.json();

    const result = await studyFeedService.recordCardAction(userId, body);
    return NextResponse.json(result);
  } catch (err) {
    return toErrorResponse(err);
  }
}
