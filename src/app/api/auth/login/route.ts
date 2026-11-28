import { NextResponse } from "next/server";
import { authService } from "@/services/auth-service";
import { toErrorResponse } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const { user } = await authService.signIn(body);
    return NextResponse.json({ user });
  } catch (err) {
    return toErrorResponse(err);
  }
}
