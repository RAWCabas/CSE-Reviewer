import { NextResponse } from "next/server";
import { requireAdminUserOr404 } from "@/lib/auth/jwt";
import { aiGenerationService } from "@/services/ai-generation-service";
import { toErrorResponse } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    await requireAdminUserOr404(req);
    const body: unknown = await req.json();
    const result = await aiGenerationService.runGenerationJob(body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
