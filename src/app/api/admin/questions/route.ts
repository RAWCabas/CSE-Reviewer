import { NextResponse } from "next/server";
import { requireAdminUserOr404 } from "@/lib/auth/jwt";
import { cseDataService } from "@/services/data-service";
import { toErrorResponse } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    await requireAdminUserOr404(req);
    const data = await cseDataService.getAdminQuestionsAndSets();
    return NextResponse.json(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminUserOr404(req);
    const body: unknown = await req.json();
    const newQuestion = await cseDataService.createAdminQuestion(body);
    return NextResponse.json(newQuestion);
  } catch (err) {
    return toErrorResponse(err);
  }
}
