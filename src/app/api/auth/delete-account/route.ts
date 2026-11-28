import { NextResponse } from "next/server";
import { requireSessionUser, clearSessionTokenCookie } from "@/lib/auth/jwt";
import { cseDataService } from "@/services/data-service";
import { toErrorResponse } from "@/lib/errors";

export async function DELETE(req: Request) {
  try {
    const session = await requireSessionUser(req);
    await cseDataService.deleteLearnerAccountData(session.userId);
    await clearSessionTokenCookie();
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
