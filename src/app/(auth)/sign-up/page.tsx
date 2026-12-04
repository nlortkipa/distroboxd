import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/components/auth/forms";
import { textLink } from "@/components/ui";
import { AuthHeading, AuthSwitch } from "../auth-heading";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    <>
      <AuthHeading title="Create account">
        Start a diary of every distro you&apos;ve run. It&apos;s free.
      </AuthHeading>
      <SignUpForm />
      <AuthSwitch>
        Already have an account?{" "}
        <Link href="/sign-in" className={textLink}>
          Sign in
        </Link>
      </AuthSwitch>
    </>
  );
}
