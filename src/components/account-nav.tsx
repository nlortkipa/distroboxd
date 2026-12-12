import Link from "next/link";
import { LuUserRound } from "react-icons/lu";

import { getCurrentUser } from "@/lib/auth/current-user";
import { LogoutButton } from "./logout-button";

/** Header links for visitors. Also the fallback while the session loads. */
export function GuestLinks() {
  return (
    <>
      <Link href="/login" className="py-2 hover:text-lavender">
        Log in
      </Link>
      <Link href="/create-account" className="primary-action">
        Create account
      </Link>
    </>
  );
}

/** Reads the session cookie, so render it inside `<Suspense>`. */
export async function AccountNav() {
  const user = await getCurrentUser();
  if (!user) return <GuestLinks />;
  return (
    <>
      <span className="flex items-center gap-2 text-mist">
        <LuUserRound aria-hidden="true" size={18} />
        <span className="sr-only">Logged in as </span>
        {user.username}
      </span>
      <LogoutButton />
    </>
  );
}
