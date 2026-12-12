import Link from "next/link";
import { Suspense } from "react";
import { LuArrowLeft } from "react-icons/lu";

import { VerifyEmailForm } from "@/components/verify-email-form";

export const metadata = { title: "Verify email" };

export default function VerifyEmailPage() {
  return (
    <>
      <h1>Check your email</h1>
      {/* The form reads ?email= from the URL, which isn't known until request time. */}
      <Suspense fallback={<p className="mt-3 text-mist">Loading…</p>}>
        <VerifyEmailForm />
      </Suspense>
      <Link
        href="/create-account"
        className="mx-auto mt-6 flex w-fit items-center gap-2"
      >
        <LuArrowLeft aria-hidden="true" /> Use a different email
      </Link>
    </>
  );
}
