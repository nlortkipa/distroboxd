import type { Metadata } from "next";
import { SignInForm } from "@/components/auth/forms";
import { AuthHeading, AuthSwitch } from "../auth-heading";
import { RedirectIfSignedIn } from "../redirect-if-signed-in";
import { NextInput, NextLink } from "../with-next";

export const metadata: Metadata = { title: "Sign in" };

const FORM_ID = "sign-in-form";

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <>
      <RedirectIfSignedIn searchParams={searchParams} />
      <AuthHeading title="Sign in">Pick up your diary where you left off.</AuthHeading>
      <SignInForm id={FORM_ID} />
      <NextInput form={FORM_ID} searchParams={searchParams} />
      <AuthSwitch>
        New to distroboxd?{" "}
        <NextLink href="/sign-up" searchParams={searchParams}>
          Create account
        </NextLink>
      </AuthSwitch>
    </>
  );
}
