import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResendCodeForm, VerifyEmailForm } from "@/components/auth/forms";
import { textLink } from "@/components/ui";
import { CODE_TTL_MINUTES } from "@/lib/auth/config";
import { AuthHeading, AuthSwitch } from "../auth-heading";
import { emailParam } from "../email-param";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <Suspense>
      <VerifyEmail searchParams={searchParams} />
    </Suspense>
  );
}

async function VerifyEmail({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const email = await emailParam(searchParams);

  return (
    <>
      <AuthHeading title="Check your email">
        {email ? (
          <>
            We sent a 6-digit code to <span className="font-medium text-fg">{email}</span>. Enter it
            to finish creating your account. It expires in {CODE_TTL_MINUTES} minutes.
          </>
        ) : (
          <>Enter the email you signed up with and the 6-digit code we sent to it.</>
        )}
      </AuthHeading>
      <VerifyEmailForm email={email} />
      {email && (
        <div className="mt-6">
          <ResendCodeForm email={email} purpose="email-verification" />
        </div>
      )}
      <AuthSwitch>
        Wrong email?{" "}
        <Link href="/sign-up" className={textLink}>
          Sign up again
        </Link>
      </AuthSwitch>
    </>
  );
}
