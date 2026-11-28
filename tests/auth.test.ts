import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "fs";
import path from "path";
import {
  createSignedJwt,
  verifyJwtToken,
  requireAdminUserOr404 as checkAdminPageGate,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/jwt";
import { CseUserSchema, CseQuestionSchema } from "@/lib/schemas/schema";
import { shouldShowAdminSection } from "@/components/app-nav";
import {
  GET as adminGetQuestions,
  POST as adminPostQuestion,
} from "@/app/api/admin/questions/route";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as signupRoute } from "@/app/api/auth/signup/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { GET as meRoute } from "@/app/api/auth/me/route";
import { DELETE as deleteAccountRoute } from "@/app/api/auth/delete-account/route";
import { POST as createQuizRoute } from "@/app/api/quiz/route";
import {
  GET as getAttemptRoute,
  POST as submitAttemptRoute,
} from "@/app/api/quiz/[attemptId]/route";
import { GET as getStatsRoute } from "@/app/api/stats/route";

// Mock next/headers cookie store
const mockCookieMap = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const val = mockCookieMap.get(name);
      return val ? { name, value: val } : undefined;
    },
    set: (name: string, value: string) => {
      mockCookieMap.set(name, value);
    },
    delete: (name: string) => {
      mockCookieMap.delete(name);
    },
  }),
}));

describe("Step 1 & 2: Section 12 Schemas & Security Invariants", () => {
  it("CseUserSchema rejects storing any role field (role comes only from Cognito group)", () => {
    const validUser = {
      userId: "sub_12345",
      displayName: "Maria Clara",
      track: "professional",
      dailyGoal: 15,
      streakDays: 3,
      lastActiveDate: "2026-11-28",
      createdAt: new Date().toISOString(),
    };
    expect(CseUserSchema.safeParse(validUser).success).toBe(true);

    const userWithRole = {
      ...validUser,
      role: "admin",
    };
    expect(CseUserSchema.safeParse(userWithRole).success).toBe(false);
  });

  it("CseQuestionSchema rejects a question whose correctOptionId is not in the 4 options", () => {
    const badQuestion = {
      questionId: "q_1",
      category: "general_info",
      topic: "RA 6713",
      track: "professional",
      stem: "Within how many working days must public officials respond to letters?",
      options: [
        { id: "opt_1", text: "5 working days" },
        { id: "opt_2", text: "10 working days" },
        { id: "opt_3", text: "15 working days" },
        { id: "opt_4", text: "30 working days" },
      ],
      correctOptionId: "opt_999", // not in options!
      explanation: "Section 5(a) of RA 6713 requires 15 working days.",
      difficulty: "easy",
      angle: "definition",
      sourceChunkId: "chunk_1",
      resourceId: "res_1",
      textHash: "hash_1",
      status: "live",
      reportCount: 0,
      createdAt: new Date().toISOString(),
    };

    expect(CseQuestionSchema.safeParse(badQuestion).success).toBe(false);
  });
});

describe("Step 2: Hidden Admin & Server-Side 404 Protection (Section 8 & Section 13)", () => {
  beforeEach(() => {
    mockCookieMap.clear();
  });

  it("a signed-out request gets 404 on /api/admin/* and /admin/* page gate", async () => {
    const getReq = new Request("http://localhost:3000/api/admin/questions", {
      method: "GET",
    });
    const getRes = await adminGetQuestions(getReq);
    expect(getRes.status).toBe(404);
    const body = await getRes.json();
    expect(body).toEqual({ error: "Page not found." });

    const postReq = new Request("http://localhost:3000/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "Unauthorized question",
        options: ["A", "B", "C", "D"],
      }),
    });
    const postRes = await adminPostQuestion(postReq);
    expect(postRes.status).toBe(404);

    await expect(checkAdminPageGate(getReq)).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it("a learner token (no admin group) gets 404 on /api/admin/* and /admin/* page gate", async () => {
    const learnerToken = createSignedJwt({
      sub: "learner_sub_001",
      email: "learner@example.com",
      name: "Learner One",
      groups: [],
    });

    const getReq = new Request("http://localhost:3000/api/admin/questions", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${learnerToken}`,
      },
    });
    const getRes = await adminGetQuestions(getReq);
    expect(getRes.status).toBe(404);

    const postReq = new Request("http://localhost:3000/api/admin/questions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${learnerToken}`,
      },
      body: JSON.stringify({
        text: "Learner trying to add question",
        options: ["A", "B", "C", "D"],
      }),
    });
    const postRes = await adminPostQuestion(postReq);
    expect(postRes.status).toBe(404);

    await expect(checkAdminPageGate(getReq)).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it("an expired or tampered token is rejected and gets 404 on /api/admin/*", async () => {
    const expiredAdminToken = createSignedJwt({
      sub: "admin_sub_001",
      email: "admin@example.com",
      groups: ["admin"],
      expiresInSeconds: -60,
    });

    expect(await verifyJwtToken(expiredAdminToken)).toBeNull();

    const tamperedToken =
      createSignedJwt({
        sub: "admin_sub_001",
        email: "admin@example.com",
        groups: ["admin"],
      }) + "tampered";
    expect(await verifyJwtToken(tamperedToken)).toBeNull();

    const req = new Request("http://localhost:3000/api/admin/questions", {
      headers: { Authorization: `Bearer ${expiredAdminToken}` },
    });
    const res = await adminGetQuestions(req);
    expect(res.status).toBe(404);
  });

  it("an admin token (cognito:groups contains 'admin') succeeds on /api/admin/* and /admin/*", async () => {
    const adminToken = createSignedJwt({
      sub: "admin_sub_001",
      email: "admin@example.com",
      name: "Admin User",
      groups: ["admin"],
    });

    const getReq = new Request("http://localhost:3000/api/admin/questions", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
    const getRes = await adminGetQuestions(getReq);
    expect(getRes.status).toBe(200);
    const data = await getRes.json();
    expect(Array.isArray(data.questions)).toBe(true);

    const adminUser = await checkAdminPageGate(getReq);
    expect(adminUser.isAdmin).toBe(true);
    expect(adminUser.groups).toContain("admin");
  });

  it("sidebar shows the ADMIN block ONLY when the verified token has the 'admin' group", async () => {
    expect(shouldShowAdminSection(null)).toBe(false);

    const learnerSession = await verifyJwtToken(
      createSignedJwt({
        sub: "learner_1",
        email: "learner@example.com",
        groups: [],
      })
    );
    expect(shouldShowAdminSection(learnerSession)).toBe(false);

    const adminSession = await verifyJwtToken(
      createSignedJwt({
        sub: "admin_1",
        email: "admin@example.com",
        groups: ["admin"],
      })
    );
    expect(shouldShowAdminSection(adminSession)).toBe(true);
  });

  it("sign-in page source code never mentions 'admin' or 'Admin login'", () => {
    const loginPageSource = fs.readFileSync(
      path.join(process.cwd(), "src/app/login/page.tsx"),
      "utf-8"
    );
    expect(loginPageSource.toLowerCase()).not.toContain("admin");
  });
});

describe("Step 2: Learner Data Isolation & Account Lifecycle", () => {
  beforeEach(() => {
    mockCookieMap.clear();
  });

  it("a learner cannot read or submit another learner's exam attempt or stats", async () => {
    const learnerAToken = createSignedJwt({
      sub: "learner_A_sub",
      email: "a@example.com",
      name: "Learner A",
      groups: [],
    });
    const learnerBToken = createSignedJwt({
      sub: "learner_B_sub",
      email: "b@example.com",
      name: "Learner B",
      groups: [],
    });

    // Learner A creates an exam attempt (even if body tries to spoof userId, token sub wins)
    const createReq = new Request("http://localhost:3000/api/quiz", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${learnerAToken}`,
      },
      body: JSON.stringify({
        quizType: "sprint",
        level: "professional",
        userId: "spoofed_other_user",
      }),
    });
    const createRes = await createQuizRoute(createReq);
    expect(createRes.status).toBe(200);
    const attemptA = await createRes.json();
    expect(attemptA.userId).toBe("learner_A_sub");

    // Learner B tries to GET Learner A's attempt -> gets 404
    const getByBReq = new Request(
      `http://localhost:3000/api/quiz/${attemptA.id}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${learnerBToken}` },
      }
    );
    const getByBRes = await getAttemptRoute(getByBReq, {
      params: Promise.resolve({ attemptId: attemptA.id }),
    });
    expect(getByBRes.status).toBe(404);

    // Learner B tries to POST answers to Learner A's attempt -> gets 404
    const postByBReq = new Request(
      `http://localhost:3000/api/quiz/${attemptA.id}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${learnerBToken}`,
        },
        body: JSON.stringify({ answers: {}, timeSpentSeconds: 10 }),
      }
    );
    const postByBRes = await submitAttemptRoute(postByBReq, {
      params: Promise.resolve({ attemptId: attemptA.id }),
    });
    expect(postByBRes.status).toBe(404);

    // Learner B tries to fetch stats with ?userId=learner_A_sub -> scoped strictly to learner_B_sub
    const statsByBReq = new Request(
      "http://localhost:3000/api/stats?userId=learner_A_sub",
      {
        method: "GET",
        headers: { Authorization: `Bearer ${learnerBToken}` },
      }
    );
    const statsByBRes = await getStatsRoute(statsByBReq);
    expect(statsByBRes.status).toBe(200);
    const statsData = await statsByBRes.json();
    expect(statsData.userId).toBe("learner_B_sub");
  });

  it("signs up, logs in, reads /api/auth/me, and deletes account data cleanly", async () => {
    const signupReq = new Request("http://localhost:3000/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Rizal Examinee",
        email: "rizal@example.com",
        password: "Password123!",
      }),
    });
    const signupRes = await signupRoute(signupReq);
    expect(signupRes.status).toBe(201);

    const loginReq = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "rizal@example.com",
        password: "Password123!",
      }),
    });
    const loginRes = await loginRoute(loginReq);
    expect(loginRes.status).toBe(200);
    const loginData = await loginRes.json();
    expect(loginData.user.isAdmin).toBe(false);
    expect(loginData.user.groups).toEqual([]);
    expect(mockCookieMap.has(SESSION_COOKIE_NAME)).toBe(true);

    // GET /api/auth/me
    const meReq = new Request("http://localhost:3000/api/auth/me");
    const meRes = await meRoute(meReq);
    expect(meRes.status).toBe(200);

    // DELETE /api/auth/delete-account
    const delReq = new Request("http://localhost:3000/api/auth/delete-account", {
      method: "DELETE",
    });
    const delRes = await deleteAccountRoute(delReq);
    expect(delRes.status).toBe(200);
    expect(mockCookieMap.has(SESSION_COOKIE_NAME)).toBe(false);

    // Subsequent /api/auth/me returns 401
    const afterLogoutMeRes = await meRoute(
      new Request("http://localhost:3000/api/auth/me")
    );
    expect(afterLogoutMeRes.status).toBe(401);
  });
});
