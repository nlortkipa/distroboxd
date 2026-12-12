import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Create account" };

export default function CreateAccountPage() {
  return (
    <>
      <h1>Create account</h1>
      <p className="mt-3 text-mist">Start your Linux distro diary.</p>
      <AuthForm mode="signup" />
      <p className="text-center text-mist">
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </>
  );
}
