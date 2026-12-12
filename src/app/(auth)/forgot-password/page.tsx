import Link from "next/link";
import { LuArrowLeft } from "react-icons/lu";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1>Reset password</h1>
      <p className="mt-3 text-mist">
        Enter the email address you used to sign up.
      </p>
      <AuthForm mode="reset" />
      <Link href="/login" className="mx-auto flex w-fit items-center gap-2">
        <LuArrowLeft aria-hidden="true" /> Back to log in
      </Link>
    </>
  );
}
