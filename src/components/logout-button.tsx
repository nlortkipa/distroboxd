"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuCircleAlert, LuLogOut } from "react-icons/lu";

import { postJson } from "@/lib/post-json";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function logOut() {
    if (pending) return;
    setPending(true);
    setError(undefined);
    const result = await postJson("/api/auth/logout", {});
    if (result.ok) {
      router.replace("/");
      router.refresh();
    } else {
      setPending(false);
      // Still logged in: say so, and leave the button to try again.
      setError(
        result.error === "Something went wrong. Try again."
          ? "Couldn’t log out. Try again."
          : result.error,
      );
    }
  }

  return (
    <>
      {error && (
        <span
          role="alert"
          className="flex items-center gap-1.5 text-sm whitespace-normal text-error"
        >
          <LuCircleAlert aria-hidden="true" size={16} className="shrink-0" />
          {error}
        </span>
      )}
      <button type="button" onClick={logOut} aria-disabled={pending}>
        <LuLogOut aria-hidden="true" />
        {pending ? "Logging out…" : "Log out"}
      </button>
    </>
  );
}
