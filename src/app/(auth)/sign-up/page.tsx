import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/forms";
import { AuthHeading, AuthSwitch } from "../auth-heading";
import { RedirectIfSignedIn } from "../redirect-if-signed-in";
import { NextInput, NextLink } from "../with-next";

export const metadata: Metadata = { title: "Create account" };

const FORM_ID = "sign-up-form";

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <>
      <RedirectIfSignedIn searchParams={searchParams} />
      <AuthHeading title="Create account">
        Start a diary of every distro you&apos;ve run. It&apos;s free.
      </AuthHeading>
      <SignUpForm id={FORM_ID} />
      <NextInput form={FORM_ID} searchParams={searchParams} />
      <AuthSwitch>
        Already have an account?{" "}
        <NextLink href="/sign-in" searchParams={searchParams}>
          Sign in
        </NextLink>
      </AuthSwitch>
    </>
  );
}
