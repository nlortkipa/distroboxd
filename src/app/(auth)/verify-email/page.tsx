import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { VerifyEmailFlow } from "@/components/auth/forms";
import { textLink } from "@/components/ui";
import { CODE_TTL_MINUTES } from "@/lib/auth/config";
import { authHref } from "@/lib/auth/next-path";
import { AuthHeading, AuthSwitch } from "../auth-heading";
import { RedirectIfSignedIn } from "../redirect-if-signed-in";
import { emailParam, nextParam } from "../search-params";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <Suspense>
      <RedirectIfSignedIn searchParams={searchParams} matchEmail />
      <VerifyEmail searchParams={searchParams} />
    </Suspense>
  );
}

async function VerifyEmail({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const [email, next] = await Promise.all([emailParam(searchParams), nextParam(searchParams)]);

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
      <VerifyEmailFlow email={email} next={next} />
      <AuthSwitch>
        Wrong email?{" "}
        <Link href={authHref("/sign-up", { next })} className={textLink}>
          Sign up again
        </Link>
      </AuthSwitch>
    </>
  );
}
