import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { chooseTodayAction } from "@/services/data-service";
import { getPlainProgressLabel } from "@/services/quiz-engine";

function collectTsxFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(full));
    } else if (entry.name.endsWith(".tsx")) {
      results.push(full);
    }
  }
  return results;
}

describe("Step 9 — Dashboard and plain words (Section 2, 4.1, 13 & 14.9)", () => {
  it("chooses the exact 'What should I do today?' button by Section 4.1 rules", () => {
    const sampleSubjects = [
      {
        id: "verbal",
        name: "Verbal Ability",
        accuracy: 85,
        totalAnswered: 10,
        passed: true,
      },
      {
        id: "numerical",
        name: "Numerical Ability",
        accuracy: 50,
        totalAnswered: 10,
        passed: false,
      },
    ];

    // Rule 1: If no exam yet -> "Take your first practice exam"
    const step1 = chooseTodayAction({
      totalAttempts: 0,
      activeMistakes: 0,
      subjectStats: sampleSubjects,
    });
    expect(step1.buttonText).toBe("Take your first practice exam");
    expect(step1.href).toBe("/quiz");

    // Rule 2: If the Mistake Vault has questions -> "Fix your mistakes"
    const step2 = chooseTodayAction({
      totalAttempts: 2,
      activeMistakes: 4,
      subjectStats: sampleSubjects,
    });
    expect(step2.buttonText).toBe("Fix your mistakes");
    expect(step2.href).toBe("/vault");

    // Rule 3: Otherwise -> "Practice your weakest subject"
    const step3 = chooseTodayAction({
      totalAttempts: 2,
      activeMistakes: 0,
      subjectStats: sampleSubjects,
    });
    expect(step3.buttonText).toBe("Practice your weakest subject");
    expect(step3.href).toBe("/quiz?category=numerical");
  });

  it("maps subject accuracy and item count to plain words: On track, Getting there, Needs practice, Not started", () => {
    expect(getPlainProgressLabel(0, 0)).toBe("Not started");
    expect(getPlainProgressLabel(45, 5)).toBe("Needs practice");
    expect(getPlainProgressLabel(68, 10)).toBe("Getting there");
    expect(getPlainProgressLabel(80, 10)).toBe("On track");
    expect(getPlainProgressLabel(92.5, 20)).toBe("On track");
  });

  it("applies all Section 2 plain-word replacements on the Dashboard and Mistake Vault", () => {
    const dashboardSource = fs.readFileSync(
      path.join(process.cwd(), "src/app/page.tsx"),
      "utf8"
    );

    expect(dashboardSource).toContain("Dashboard");
    expect(dashboardSource).toContain("What should I do today?");
    expect(dashboardSource).toContain("Take your first practice exam");
    expect(dashboardSource).toContain("Passing score: 80%");
    expect(dashboardSource).toContain("Your score so far");
    expect(dashboardSource).toContain("exams taken");
    expect(dashboardSource).toContain("Questions you got wrong");
    expect(dashboardSource).toContain("Your progress by subject");
    expect(dashboardSource).toContain("Quick practice (10 questions)");

    // Removed old jargon
    expect(dashboardSource).not.toContain("Examinee Command Center");
    expect(dashboardSource).not.toContain("Establish Your Baseline Rating");
    expect(dashboardSource).not.toContain("CSC 80.00% Statutory Benchmark");
    expect(dashboardSource).not.toContain("Category & Topic Mastery Matrix");
    expect(dashboardSource).not.toContain("67s/item official CSC pacing ring active");
  });

  it("Section 13 Plain-words check: no screen (.tsx file in src/) shows Leitner, SRS, Statutory, Curate, Terminal-timer, Active Recall, or 2-Strike", () => {
    const uiFiles = [
      ...collectTsxFiles(path.join(process.cwd(), "src/app")),
      ...collectTsxFiles(path.join(process.cwd(), "src/components")),
    ];
    expect(uiFiles.length).toBeGreaterThan(0);

    const bannedPatterns: Array<{ label: string; regex: RegExp }> = [
      { label: "Leitner", regex: /\bLeitner\b/i },
      { label: "SRS", regex: /\bSRS\b/ },
      { label: "Statutory", regex: /\bStatutory\b/i },
      { label: "Curate", regex: /\bCurate\b/i },
      { label: "Terminal-timer", regex: /Terminal-timer/i },
      { label: "Active Recall", regex: /Active Recall/i },
      { label: "2-Strike", regex: /2-Strike/i },
    ];

    for (const file of uiFiles) {
      const content = fs.readFileSync(file, "utf8");
      const rel = path.relative(process.cwd(), file);
      for (const banned of bannedPatterns) {
        expect(
          banned.regex.test(content),
          `Found banned word "${banned.label}" in ${rel}`
        ).toBe(false);
      }
    }
  });
});
