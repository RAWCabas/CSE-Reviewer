import { NextResponse } from "next/server";
import { requireAdminUserOr404 } from "@/lib/auth/jwt";
import { fileReaderService } from "@/services/file-reader-service";
import { toErrorResponse } from "@/lib/errors";

export async function PATCH(req: Request) {
  try {
    await requireAdminUserOr404(req);
    const body: unknown = await req.json();
    const updated = await fileReaderService.updateChunkTags(body);
    return NextResponse.json({ chunk: updated });
  } catch (err) {
    return toErrorResponse(err);
  }
}
