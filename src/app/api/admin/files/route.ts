import { NextResponse } from "next/server";
import { requireAdminUserOr404 } from "@/lib/auth/jwt";
import { fileReaderService } from "@/services/file-reader-service";
import { toErrorResponse } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    await requireAdminUserOr404(req);
    const overview = await fileReaderService.getAdminConsoleOverview();
    return NextResponse.json(overview);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminUserOr404(req);
    const body: unknown = await req.json();
    const result = await fileReaderService.uploadAndReadFile(body, admin.userId);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
