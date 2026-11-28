import { NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/auth/jwt";
import { cseDataService } from "@/services/data-service";
import { toErrorResponse } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    const userId = session ? session.userId : "user_default";
    const stats = await cseDataService.getDashboardStats(userId);
    return NextResponse.json(stats);
  } catch (err) {
    return toErrorResponse(err);
  }
}
