import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResendCodeForm, ResetPasswordForm } from "@/components/auth/forms";
import { textLink } from "@/components/ui";
import { CODE_TTL_MINUTES } from "@/lib/auth/config";
import { AuthHeading, AuthSwitch } from "../auth-heading";
import { emailParam } from "../email-param";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Suspense>
      <ResetPassword searchParams={searchParams} />
    </Suspense>
  );
}

async function ResetPassword({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const email = await emailParam(searchParams);

  return (
    <>
      <AuthHeading title="Choose a new password">
        {email ? (
          <>
            If <span className="font-medium text-fg">{email}</span> has an account, we sent it a
            6-digit code. It expires in {CODE_TTL_MINUTES} minutes.
          </>
        ) : (
          <>Enter your email, the 6-digit code we sent to it, and a new password.</>
        )}
      </AuthHeading>
      <ResetPasswordForm email={email} />
      {email && (
        <div className="mt-6">
          <ResendCodeForm email={email} purpose="forget-password" />
        </div>
      )}
      <AuthSwitch>
        Wrong email?{" "}
        <Link href="/forgot-password" className={textLink}>
          Start again
        </Link>
      </AuthSwitch>
    </>
  );
}
