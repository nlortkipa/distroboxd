import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <>
      <h1>Welcome back</h1>
      <p className="mt-3 text-mist">Log in to your distroboxd account.</p>
      <AuthForm mode="login" />
      <p className="text-center text-mist">
        New to distroboxd? <Link href="/create-account">Create account</Link>
      </p>
    </>
  );
}
