import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/auth-forms";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = {
  title: "Sign In",
};

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      intro={
        <>
          New here?{" "}
          <Link href="/signup" className="font-medium text-snow underline decoration-ember underline-offset-4 hover:decoration-2">
            Create an account
          </Link>
        </>
      }
      seed={11}
    >
      <LoginForm />
    </AuthShell>
  );
}
