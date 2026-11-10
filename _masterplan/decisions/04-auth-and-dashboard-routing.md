# Decision 04: Authentication & Dashboard Routing (AWS Cognito + Server Session)

## Context
In previous projects, user authentication, session synchronization, and dashboard transitions suffered from:
1. Token desynchronization between client `localStorage` and server middleware.
2. Stale caching after logout causing back-button history leaks.
3. Infinite redirect loops between `/login` and `/dashboard`.
4. Fragile role boundaries between `admin` and `learner`.

## Decision

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant NextApp as Next.js App (Server & Middleware)
    participant Cognito as AWS Cognito User Pool

    Note over User,Cognito: 1. Registration (One-time Email OTP)
    User->>NextApp: Name, Email, Password, Level (Prof / Sub-Prof)
    NextApp->>Cognito: SignUp
    Cognito-->>User: Sends 6-digit verification code to email
    User->>NextApp: Enters 6-digit verification code
    NextApp->>Cognito: ConfirmSignUp
    NextApp-->>User: Account Verified! Redirect to /login

    Note over User,Cognito: 2. Daily Login (Instant - No OTP Code Required)
    User->>NextApp: Email & Password
    NextApp->>Cognito: InitiateAuth (USER_PASSWORD_AUTH)
    Cognito-->>NextApp: Returns IdToken, AccessToken & RefreshToken
    NextApp->>NextApp: Seals tokens in HttpOnly, SameSite=Lax, Secure Cookie (cse_session)
    NextApp-->>User: Immediate Redirect to /dashboard

    Note over User,Cognito: 3. Silent Mid-Exam Token Refresh
    NextApp->>NextApp: Middleware detects AccessToken expiring (< 5 mins)
    NextApp->>Cognito: InitiateAuth (REFRESH_TOKEN_AUTH)
    Cognito-->>NextApp: Issues fresh AccessToken
    NextApp->>NextApp: Updates cse_session cookie seamlessly in response headers
    Note over NextApp: Learner NEVER gets logged out mid-exam!

    Note over User,Cognito: 4. Atomic Logout
    User->>NextApp: Clicks "Logout"
    NextApp->>NextApp: Clears cse_session cookie (maxAge: 0, path: '/')
    NextApp-->>User: Hard redirect to /login with Cache-Control: no-store
```

### Key Architectural Guarantees:
1. **Server-Authoritative `HttpOnly` Cookie (`cse_session`):** Client-side JavaScript cannot access or desynchronize it.
2. **Deterministic Route Whitelist:**
   - **Public Routes:** `/`, `/login`, `/signup`, `/verify-email`, `/forgot-password`, `/reset-password`.
   - **Learner Routes:** `/dashboard`, `/reviewer/*`, `/quiz/*`, `/mistake-vault`, `/coach`, `/settings`.
   - **Admin Routes:** `/admin/*` (Strictly checks `role === 'admin'`).
   - If an unauthenticated user hits `/dashboard`, they are redirected to `/login?from=/dashboard`. Upon login, they return directly to `/dashboard`.
   - If an authenticated user hits `/login` or `/signup`, they are redirected to `/dashboard`.
3. **Admin Setup (Option B - Zero-Trust):**
   - No secret registration codes are exposed on the frontend.
   - The primary admin registers normally via the app and verifies their email.
   - Upon confirmation, if `email === process.env.PRIMARY_ADMIN_EMAIL`, the system automatically assigns the user to Cognito's `admin` group.
   - The primary admin can promote other verified users to the `admin` group directly from the Admin Console.
4. **Data Privacy (RA 10173 Compliance):**
   - Under `/settings/account`, learners have a **"Delete Account"** option that wipes their Cognito identity, DynamoDB user records, attempts, stats, and mistake vault entries.

