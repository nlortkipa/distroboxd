import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "@/components/auth/auth-forms";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = {
  title: "Create Account",
};

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your account"
      intro={
        <>
          Already have one?{" "}
          <Link href="/login" className="font-medium text-snow underline decoration-ember underline-offset-4 hover:decoration-2">
            Sign in
          </Link>
        </>
      }
      seed={0}
    >
      <SignupForm />
    </AuthShell>
  );
}
