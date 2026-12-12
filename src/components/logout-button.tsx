"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { postJson } from "@/lib/post-json";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function logOut() {
    if (pending) return;
    setPending(true);
    await postJson("/api/auth/logout", {});
    setPending(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logOut}
      aria-disabled={pending}
      className="primary-action"
    >
      {pending ? "Logging out…" : "Log out"}
    </button>
  );
}
