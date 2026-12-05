import type { Metadata } from "next";
import Link from "next/link";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import { AuthHeading } from "../auth-heading";

export const metadata: Metadata = { title: "Account deleted" };

/** Where deleting an account lands, so it doesn't end in silence. */
export default function AccountDeletedPage() {
  return (
    <>
      <AuthHeading title="Account deleted">
        Your account and everything in it are gone, and you&apos;ve been signed out. Thanks for
        trying distroboxd.
      </AuthHeading>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/" className={buttonPrimary}>
          Go to home page
        </Link>
        <Link href="/sign-up" className={buttonSecondary}>
          Create a new account
        </Link>
      </div>
    </>
  );
}
