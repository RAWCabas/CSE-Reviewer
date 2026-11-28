import { NextResponse } from "next/server";
import { authService } from "@/services/auth-service";
import { toErrorResponse } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const result = await authService.forgotPassword(body);
    return NextResponse.json(result);
  } catch (err) {
    return toErrorResponse(err);
  }
}
