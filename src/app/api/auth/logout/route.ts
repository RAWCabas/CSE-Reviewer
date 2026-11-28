import { NextResponse } from "next/server";
import { authService } from "@/services/auth-service";
import { toErrorResponse } from "@/lib/errors";

export async function POST() {
  try {
    await authService.signOut();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
