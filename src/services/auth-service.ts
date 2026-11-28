import crypto from "crypto";
import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
} from "amazon-cognito-identity-js";
import {
  SignInInputSchema,
  SignUpInputSchema,
  ConfirmSignUpInputSchema,
  ResendCodeInputSchema,
  ForgotPasswordInputSchema,
  ResetPasswordInputSchema,
  SessionUser,
  SignUpResult,
  SignUpResultSchema,
} from "@/lib/schemas/schema";
import {
  getAwsRegion,
  getCognitoClientId,
  getCognitoUserPoolId,
} from "@/lib/config";
import { AppError } from "@/lib/errors";
import {
  createSignedJwt,
  verifyJwtToken,
  setSessionTokenCookie,
  clearSessionTokenCookie,
} from "@/lib/auth/jwt";

// Local registered users table for offline/dev & unit test verification
interface LocalUserRecord {
  userId: string;
  email: string;
  displayName: string;
  passwordHash: string;
  confirmed: boolean;
}

const localUsersByEmail = new Map<string, LocalUserRecord>();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function deterministicUserId(email: string): string {
  return `user_${crypto.createHash("sha256").update(email).digest("hex").slice(0, 16)}`;
}

function srpAuthenticate({
  email,
  password,
  userPoolId,
  clientId,
}: {
  email: string;
  password: string;
  userPoolId: string;
  clientId: string;
}): Promise<{ idToken: string; payload: Record<string, unknown> }> {
  return new Promise((resolve, reject) => {
    const pool = new CognitoUserPool({
      UserPoolId: userPoolId,
      ClientId: clientId,
    });
    const user = new CognitoUser({ Username: email, Pool: pool });
    const authDetails = new AuthenticationDetails({
      Username: email,
      Password: password,
    });

    user.authenticateUser(authDetails, {
      onSuccess: (session) => {
        const idToken = session.getIdToken().getJwtToken();
        const payload =
          (typeof session.getIdToken().decodePayload === "function"
            ? session.getIdToken().decodePayload()
            : (
                session.getIdToken() as unknown as {
                  payload?: Record<string, unknown>;
                }
              ).payload) || {};
        resolve({ idToken, payload });
      },
      onFailure: (err) => reject(err),
    });
  });
}

export class AuthService {
  /**
   * Authenticates a user (learner or admin) on the single sign-in screen.
   * Admin status comes strictly from `cognito:groups` in the verified token.
   */
  async signIn(rawInput: unknown): Promise<{ user: SessionUser; token: string }> {
    const { email, password } = SignInInputSchema.parse(rawInput);
    const userPoolId = getCognitoUserPoolId();
    const clientId = getCognitoClientId();

    if (userPoolId && clientId) {
      try {
        const { payload } = await srpAuthenticate({
          email,
          password,
          userPoolId,
          clientId,
        });

        const sub = String(payload.sub || deterministicUserId(email));
        const name = String(
          payload.name || payload.given_name || email.split("@")[0]
        );
        const groups = Array.isArray(payload["cognito:groups"])
          ? payload["cognito:groups"].map(String)
          : [];

        const sealedToken = createSignedJwt({
          sub,
          email,
          name,
          groups,
        });
        const verified = await verifyJwtToken(sealedToken);
        if (!verified) {
          throw AppError.unauthorized("Could not verify your session token.");
        }
        await setSessionTokenCookie(sealedToken);
        return { user: verified, token: sealedToken };
      } catch (err: unknown) {
        if (err instanceof AppError) throw err;
        const cognitoErr = err as { name?: string };
        if (cognitoErr.name === "UserNotConfirmedException") {
          throw AppError.forbidden(
            "Please enter the confirmation code sent to your email before signing in."
          );
        }
        if (
          cognitoErr.name === "NotAuthorizedException" ||
          cognitoErr.name === "UserNotFoundException"
        ) {
          throw AppError.unauthorized("That email or password did not match.");
        }
        throw AppError.unauthorized("Sign-in failed. Please try again.");
      }
    }

    // Local / Offline Dev Mode: nobody becomes admin via sign-up; all local sign-ups have groups: []
    const existing = localUsersByEmail.get(email);
    if (existing && existing.passwordHash !== hashPassword(password)) {
      throw AppError.unauthorized("That email or password did not match.");
    }

    const userId = existing?.userId || deterministicUserId(email);
    const displayName = existing?.displayName || email.split("@")[0];

    const token = createSignedJwt({
      sub: userId,
      email,
      name: displayName,
      groups: [], // Never grants admin from local sign-in
    });
    const verified = await verifyJwtToken(token);
    if (!verified) {
      throw AppError.internal("Failed to create session.");
    }

    await setSessionTokenCookie(token);
    return { user: verified, token };
  }

  /**
   * Registers a new learner account. Nobody can become admin from the app.
   */
  async signUp(rawInput: unknown): Promise<SignUpResult> {
    const { name, email, password } = SignUpInputSchema.parse(rawInput);
    const userPoolId = getCognitoUserPoolId();
    const clientId = getCognitoClientId();
    const region = getAwsRegion();

    if (userPoolId && clientId) {
      const response = await fetch(
        `https://cognito-idp.${region}.amazonaws.com/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-amz-json-1.1",
            "X-Amz-Target": "AWSCognitoIdentityProviderService.SignUp",
          },
          body: JSON.stringify({
            ClientId: clientId,
            Username: email,
            Password: password,
            UserAttributes: [
              { Name: "email", Value: email },
              { Name: "name", Value: name },
            ],
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        if (data.__type === "UsernameExistsException") {
          throw AppError.badRequest(
            "An account with this email already exists. Please sign in instead."
          );
        }
        if (data.__type === "InvalidPasswordException") {
          throw AppError.badRequest(
            "Please use a stronger password with at least 8 characters, including a number and a capital letter."
          );
        }
        throw AppError.badRequest("Could not create your account. Please try again.");
      }

      return SignUpResultSchema.parse({
        userId: String(data.UserSub || deterministicUserId(email)),
        email,
        displayName: name,
        confirmed: data.UserConfirmed === true,
        destination: data.CodeDeliveryDetails?.Destination || email,
      });
    }

    const userId = deterministicUserId(email);
    localUsersByEmail.set(email, {
      userId,
      email,
      displayName: name,
      passwordHash: hashPassword(password),
      confirmed: true,
    });

    return SignUpResultSchema.parse({
      userId,
      email,
      displayName: name,
      confirmed: true,
      destination: email,
    });
  }

  async confirmSignUp(rawInput: unknown): Promise<{ confirmed: true }> {
    const { email, code } = ConfirmSignUpInputSchema.parse(rawInput);
    const userPoolId = getCognitoUserPoolId();
    const clientId = getCognitoClientId();
    const region = getAwsRegion();

    if (userPoolId && clientId) {
      const response = await fetch(
        `https://cognito-idp.${region}.amazonaws.com/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-amz-json-1.1",
            "X-Amz-Target": "AWSCognitoIdentityProviderService.ConfirmSignUp",
          },
          body: JSON.stringify({
            ClientId: clientId,
            Username: email,
            ConfirmationCode: code,
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        if (data.__type === "CodeMismatchException") {
          throw AppError.badRequest(
            "That code did not match. Please check your email and try again."
          );
        }
        if (data.__type === "ExpiredCodeException") {
          throw AppError.badRequest(
            "That code has expired. Please request a new code."
          );
        }
        throw AppError.badRequest("Could not confirm your email. Please try again.");
      }
    }

    const local = localUsersByEmail.get(email);
    if (local) {
      local.confirmed = true;
    }
    return { confirmed: true };
  }

  async resendCode(rawInput: unknown): Promise<{ destination: string }> {
    const { email } = ResendCodeInputSchema.parse(rawInput);
    const userPoolId = getCognitoUserPoolId();
    const clientId = getCognitoClientId();
    const region = getAwsRegion();

    if (userPoolId && clientId) {
      const response = await fetch(
        `https://cognito-idp.${region}.amazonaws.com/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-amz-json-1.1",
            "X-Amz-Target":
              "AWSCognitoIdentityProviderService.ResendConfirmationCode",
          },
          body: JSON.stringify({
            ClientId: clientId,
            Username: email,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw AppError.badRequest("Could not resend the code right now.");
      }
      return {
        destination: data.CodeDeliveryDetails?.Destination || email,
      };
    }

    return { destination: email };
  }

  async forgotPassword(rawInput: unknown): Promise<{ destination: string }> {
    const { email } = ForgotPasswordInputSchema.parse(rawInput);
    const userPoolId = getCognitoUserPoolId();
    const clientId = getCognitoClientId();
    const region = getAwsRegion();

    if (userPoolId && clientId) {
      const response = await fetch(
        `https://cognito-idp.${region}.amazonaws.com/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-amz-json-1.1",
            "X-Amz-Target": "AWSCognitoIdentityProviderService.ForgotPassword",
          },
          body: JSON.stringify({
            ClientId: clientId,
            Username: email,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw AppError.badRequest(
          "Could not send a password reset code to that email."
        );
      }
      return {
        destination: data.CodeDeliveryDetails?.Destination || email,
      };
    }

    return { destination: email };
  }

  async resetPassword(rawInput: unknown): Promise<{ ok: true }> {
    const { email, code, newPassword } = ResetPasswordInputSchema.parse(rawInput);
    const userPoolId = getCognitoUserPoolId();
    const clientId = getCognitoClientId();
    const region = getAwsRegion();

    if (userPoolId && clientId) {
      const response = await fetch(
        `https://cognito-idp.${region}.amazonaws.com/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-amz-json-1.1",
            "X-Amz-Target":
              "AWSCognitoIdentityProviderService.ConfirmForgotPassword",
          },
          body: JSON.stringify({
            ClientId: clientId,
            Username: email,
            ConfirmationCode: code,
            Password: newPassword,
          }),
        }
      );
      if (!response.ok) {
        throw AppError.badRequest(
          "Could not reset your password. Please check your code and try again."
        );
      }
    }

    const local = localUsersByEmail.get(email);
    if (local) {
      local.passwordHash = hashPassword(newPassword);
    }
    return { ok: true };
  }

  async signOut(): Promise<void> {
    await clearSessionTokenCookie();
  }
}

export const authService = new AuthService();
