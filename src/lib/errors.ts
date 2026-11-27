import { NextResponse } from "next/server";
import { z } from "zod";

export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }

  static badRequest(message: string): AppError {
    return new AppError(message, 400);
  }

  static unauthorized(message = "Please sign in to continue."): AppError {
    return new AppError(message, 401);
  }

  static forbidden(message = "You do not have access to this action."): AppError {
    return new AppError(message, 403);
  }

  static notFound(message = "Page not found."): AppError {
    return new AppError(message, 404);
  }

  static internal(message = "Something went wrong. Please try again."): AppError {
    return new AppError(message, 500);
  }
}

/**
 * Formats any error into the Section 12 wire contract:
 * { "error": "<one plain sentence>" } with the HTTP status code.
 */
export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof AppError) {
    return NextResponse.json({ error: err.message }, { status: err.statusCode });
  }
  if (err instanceof z.ZodError) {
    const firstIssue = err.issues[0]?.message || "Please check your input and try again.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }
  return NextResponse.json(
    { error: "Something went wrong. Please try again." },
    { status: 500 }
  );
}
