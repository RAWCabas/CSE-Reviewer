import { NextResponse } from "next/server";
import { getRepository } from "@/repositories";
import { cseRepository } from "@/repositories/memory";
import { Question } from "@/lib/schemas/content";

export async function GET() {
  const repo = getRepository();
  const questions = await repo.getQuestions();
  const contentSets = await repo.getContentSets();
  return NextResponse.json({ questions, contentSets });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      subjectId = "gen_info",
      topicId = "ra_6713",
      level = "both",
      text,
      options,
      correctIndex = 0,
      explanation,
      trapExplanation,
      difficulty = "medium",
    } = body;

    if (!text || !Array.isArray(options) || options.length !== 4) {
      return NextResponse.json(
        { error: "Question text and exactly 4 options are required." },
        { status: 400 }
      );
    }

    const formattedOptions: [
      { id: string; text: string },
      { id: string; text: string },
      { id: string; text: string },
      { id: string; text: string }
    ] = [
      { id: "opt_1", text: String(options[0]) },
      { id: "opt_2", text: String(options[1]) },
      { id: "opt_3", text: String(options[2]) },
      { id: "opt_4", text: String(options[3]) },
    ];

    const newQuestion: Question = {
      id: "q_custom_" + Date.now(),
      contentSetId: "cs_evergreen",
      subjectId,
      topicId,
      level,
      text,
      options: formattedOptions,
      correctOptionId: formattedOptions[correctIndex]?.id || "opt_1",
      explanation: explanation || "Verified Civil Service Exam review item.",
      trapExplanation: trapExplanation || undefined,
      difficulty,
      status: "approved",
      verificationStatus: "verified",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const existing = await cseRepository.getQuestions();
    cseRepository.seedDatabase({
      questions: [newQuestion, ...existing],
    });

    return NextResponse.json(newQuestion);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
