import { waitUntil } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP, username } from "better-auth/plugins";
import { getDb, schema } from "@/db";
import { appUrl } from "@/lib/app-url";
import { sendEmail } from "@/lib/email/send";
import {
  existingAccountEmail,
  passwordResetCodeEmail,
  verificationCodeEmail,
} from "@/lib/email/templates";
import { CODE_LENGTH, CODE_TTL_MINUTES } from "./config";
import { PASSWORD_MAX, PASSWORD_MIN, USERNAME_MAX, USERNAME_MIN, USERNAME_RE } from "./validation";

// Better Auth handles password hashing, sessions and one-time codes. The app
// calls it from server actions (src/lib/auth/actions.ts) through `getAuth().api`;
// there is no /api/auth HTTP route, so every entry point goes through our
// validation and rate limits.

function secret() {
  const value = process.env.BETTER_AUTH_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    throw new Error("BETTER_AUTH_SECRET is not set.");
  }
  return "distroboxd-local-development-secret-do-not-use-in-production";
}

function createAuth() {
  return betterAuth({
    appName: "distroboxd",
    baseURL: appUrl(),
    secret: secret(),
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: schema.users,
        session: schema.sessions,
        account: schema.accounts,
        verification: schema.verifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
      revokeSessionsOnPasswordReset: true,
      // Someone signed up with an email that already has an account. The sign-up
      // looks successful either way so it can't be used to discover accounts;
      // the real owner gets a heads-up instead of a code.
      onExistingUserSignUp: async ({ user }) => {
        const handle = (user as { username?: string | null }).username;
        await sendEmail(existingAccountEmail(user.email, handle, appUrl()));
      },
    },
    emailVerification: {
      // Signing in to an unverified account sends a fresh code.
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    advanced: {
      // Emails go out after the response so timing doesn't reveal whether an
      // account exists. waitUntil keeps the function alive until they're sent.
      backgroundTasks: { handler: waitUntil },
    },
    plugins: [
      username({
        minUsernameLength: USERNAME_MIN,
        maxUsernameLength: USERNAME_MAX,
        usernameValidator: (value) => USERNAME_RE.test(value),
      }),
      emailOTP({
        otpLength: CODE_LENGTH,
        expiresIn: CODE_TTL_MINUTES * 60,
        allowedAttempts: 5,
        storeOTP: "hashed",
        sendVerificationOnSignUp: true,
        overrideDefaultEmailVerification: true,
        async sendVerificationOTP({ email, otp, type }) {
          if (type === "email-verification") {
            await sendEmail(verificationCodeEmail(email, otp, CODE_TTL_MINUTES));
          } else if (type === "forget-password") {
            await sendEmail(passwordResetCodeEmail(email, otp, CODE_TTL_MINUTES));
          } else {
            throw new Error(`Unhandled one-time code type: ${type}`);
          }
        },
      }),
      // Lets auth API calls in server actions set cookies. Must stay last.
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let instance: Auth | undefined;

/**
 * The Better Auth instance, created on first use so `next build` works without
 * the database URL and secret.
 */
export function getAuth(): Auth {
  return (instance ??= createAuth());
}
