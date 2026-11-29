import { NextResponse } from "next/server";
import { requireAdminUserOr404 } from "@/lib/auth/jwt";
import { fileReaderService } from "@/services/file-reader-service";
import { toErrorResponse } from "@/lib/errors";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ resourceId: string }> }
) {
  try {
    await requireAdminUserOr404(req);
    const { resourceId } = await params;
    const result = await fileReaderService.retryReadFile(resourceId);
    return NextResponse.json(result);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ resourceId: string }> }
) {
  try {
    await requireAdminUserOr404(req);
    const { resourceId } = await params;
    await fileReaderService.removeFile(resourceId);
    return NextResponse.json({ removed: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
