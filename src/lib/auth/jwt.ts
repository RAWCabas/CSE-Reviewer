import crypto from "crypto";
import { cookies } from "next/headers";
import {
  CognitoJwtClaimsSchema,
  CognitoJwtClaims,
  SessionUserSchema,
  SessionUser,
} from "@/lib/schemas/schema";
import { getAwsRegion, getCognitoUserPoolId } from "@/lib/config";
import { AppError } from "@/lib/errors";

export const SESSION_COOKIE_NAME = "cse_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSigningSecret(): string {
  return (
    process.env.AUTH_SESSION_SECRET ||
    process.env.COGNITO_CLIENT_SECRET ||
    "cse-reviewer-local-hmac-signing-key-v1"
  );
}

export function getExpectedIssuer(): string {
  const poolId = getCognitoUserPoolId();
  const region = getAwsRegion();
  if (poolId) {
    return `https://cognito-idp.${region}.amazonaws.com/${poolId}`;
  }
  return "https://cse-reviewer.local/issuer";
}

/**
 * Creates an HS256 signed JWT containing standard Cognito claims (sub, email, name, cognito:groups, iss, exp).
 * Used to seal verified sessions in an HttpOnly cookie and for deterministic testing without live AWS calls.
 */
export function createSignedJwt(params: {
  sub: string;
  email: string;
  name?: string;
  groups?: string[];
  iss?: string;
  expiresInSeconds?: number;
}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = { alg: "HS256", typ: "JWT" };
  const payload: CognitoJwtClaims = {
    sub: params.sub,
    email: params.email,
    name: params.name || params.email.split("@")[0],
    "cognito:groups": params.groups ?? [],
    iss: params.iss || getExpectedIssuer(),
    iat: nowSec,
    exp: nowSec + (params.expiresInSeconds ?? SESSION_TTL_SECONDS),
  };

  const encodedHeader = Buffer.from(JSON.stringify(header), "utf-8").toString("base64url");
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto
    .createHmac("sha256", getSigningSecret())
    .update(signingInput)
    .digest("base64url");

  return `${signingInput}.${signature}`;
}

// In-memory cache for Cognito JWKS public keys
const jwksCache = new Map<string, crypto.KeyObject>();

async function getCognitoPublicKey(kid: string, issuer: string): Promise<crypto.KeyObject | null> {
  const cacheKey = `${issuer}#${kid}`;
  if (jwksCache.has(cacheKey)) {
    return jwksCache.get(cacheKey)!;
  }
  try {
    const res = await fetch(`${issuer}/.well-known/jwks.json`);
    if (!res.ok) return null;
    const data = (await res.json()) as { keys?: Array<Record<string, unknown>> };
    for (const jwk of data.keys || []) {
      if (typeof jwk.kid === "string") {
        const pubKey = crypto.createPublicKey({
          key: jwk as unknown as crypto.JsonWebKey,
          format: "jwk",
        });
        jwksCache.set(`${issuer}#${jwk.kid}`, pubKey);
      }
    }
    return jwksCache.get(cacheKey) || null;
  } catch {
    return null;
  }
}

/**
 * Verifies a JWT's cryptographic signature (HS256 or Cognito RS256), issuer, expiry,
 * and parses `cognito:groups` and `sub` into a validated SessionUser.
 */
export async function verifyJwtToken(token: string): Promise<SessionUser | null> {
  try {
    const parts = token.trim().split(".");
    if (parts.length !== 3) return null;

    const [encodedHeader, encodedPayload, encodedSig] = parts;
    const header = JSON.parse(
      Buffer.from(encodedHeader, "base64url").toString("utf-8")
    ) as { alg?: string; kid?: string };
    const rawPayload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf-8")
    );

    const claimsResult = CognitoJwtClaimsSchema.safeParse(rawPayload);
    if (!claimsResult.success) return null;
    const claims = claimsResult.data;

    // 1. Check issuer
    const expectedIssuer = getExpectedIssuer();
    if (
      claims.iss !== expectedIssuer &&
      claims.iss !== "https://cse-reviewer.local/issuer"
    ) {
      return null;
    }

    // 2. Check expiration
    const nowSec = Math.floor(Date.now() / 1000);
    if (claims.exp <= nowSec) {
      return null;
    }

    // 3. Verify cryptographic signature
    const signingInput = `${encodedHeader}.${encodedPayload}`;
    if (header.alg === "HS256") {
      const expectedSig = crypto
        .createHmac("sha256", getSigningSecret())
        .update(signingInput)
        .digest();
      const actualSig = Buffer.from(encodedSig, "base64url");
      if (
        expectedSig.length !== actualSig.length ||
        !crypto.timingSafeEqual(expectedSig, actualSig)
      ) {
        return null;
      }
    } else if (header.alg === "RS256" && header.kid) {
      const pubKey = await getCognitoPublicKey(header.kid, claims.iss);
      if (!pubKey) return null;
      const isValid = crypto.verify(
        "RSA-SHA256",
        Buffer.from(signingInput, "utf-8"),
        pubKey,
        Buffer.from(encodedSig, "base64url")
      );
      if (!isValid) return null;
    } else {
      return null;
    }

    const groups = claims["cognito:groups"] ?? [];
    const email = claims.email || `${claims.sub}@learner.local`;
    const displayName = claims.name || email.split("@")[0] || "Learner";

    return SessionUserSchema.parse({
      userId: claims.sub,
      email,
      displayName,
      groups,
      isAdmin: groups.includes("admin"),
      expiresAt: claims.exp,
    });
  } catch {
    return null;
  }
}

/**
 * Extracts and verifies the session token from either an incoming Request
 * (Authorization: Bearer <jwt> or Cookie header) or Next.js server cookies().
 */
export async function getVerifiedSession(req?: Request): Promise<SessionUser | null> {
  // 1. Check Authorization header on Request if provided
  if (req) {
    const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice("Bearer ".length).trim();
      return verifyJwtToken(token);
    }

    const cookieHeader = req.headers.get("cookie");
    if (cookieHeader) {
      const match = cookieHeader
        .split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
      if (match) {
        const token = decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
        const verified = await verifyJwtToken(token);
        if (verified) return verified;
      }
    }
  }

  // 2. Check Next.js cookies() store
  try {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!cookieVal) return null;
    return verifyJwtToken(cookieVal);
  } catch {
    return null;
  }
}

/**
 * Requires an authenticated session (learner or admin). Throws 401 if signed out.
 */
export async function requireSessionUser(req?: Request): Promise<SessionUser> {
  const session = await getVerifiedSession(req);
  if (!session) {
    throw AppError.unauthorized("Please sign in to continue.");
  }
  return session;
}

/**
 * Section 8.2: All /admin/* pages and /api/admin/* routes verify the token on the server.
 * For anyone who is not an admin (signed in or not), answer 404 Not Found.
 */
export async function requireAdminUserOr404(req?: Request): Promise<SessionUser> {
  const session = await getVerifiedSession(req);
  if (!session || !session.isAdmin) {
    throw AppError.notFound("Page not found.");
  }
  return session;
}

export async function setSessionTokenCookie(jwtToken: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, jwtToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_TTL_SECONDS,
    path: "/",
  });
}

export async function clearSessionTokenCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
