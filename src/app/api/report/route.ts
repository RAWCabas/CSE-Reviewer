import { NextResponse } from "next/server";
import { aiGenerationService } from "@/services/ai-generation-service";
import { toErrorResponse } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const result = await aiGenerationService.reportItem(body);
    return NextResponse.json(result);
  } catch (err) {
    return toErrorResponse(err);
  }
}
