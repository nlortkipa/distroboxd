import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "@/components/auth/forms";
import { textLink } from "@/components/ui";
import { AuthHeading, AuthSwitch } from "../auth-heading";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <>
      <AuthHeading title="Sign in">Pick up your diary where you left off.</AuthHeading>
      <SignInForm />
      <AuthSwitch>
        New to distroboxd?{" "}
        <Link href="/sign-up" className={textLink}>
          Create account
        </Link>
      </AuthSwitch>
    </>
  );
}
