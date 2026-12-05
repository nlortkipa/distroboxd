import type { Metadata } from "next";
import { SignInForm } from "@/components/auth/forms";
import { AuthHeading, AuthSwitch } from "../auth-heading";
import { RedirectIfSignedIn } from "../redirect-if-signed-in";
import { NextLink } from "../with-next";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <>
      <RedirectIfSignedIn searchParams={searchParams} />
      <AuthHeading title="Sign in">Pick up your diary where you left off.</AuthHeading>
      <SignInForm />
      <AuthSwitch>
        New to distroboxd?{" "}
        <NextLink href="/sign-up" searchParams={searchParams}>
          Create account
        </NextLink>
      </AuthSwitch>
    </>
  );
}
