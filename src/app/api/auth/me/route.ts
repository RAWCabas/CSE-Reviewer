import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/jwt";
import { toErrorResponse } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req);
    return NextResponse.json({ user });
  } catch (err) {
    return toErrorResponse(err);
  }
}
