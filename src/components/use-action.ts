"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { type ApiFailure, sendJson } from "@/lib/post-json";

export type ActionError = Pick<ApiFailure, "error" | "field">;

/**
 * Sends a member action to the API and refreshes the page's server data when
 * it succeeds. Keeps track of whether a request is in flight and its error.
 */
export function useAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ActionError>();

  async function run(
    method: "POST" | "PATCH" | "DELETE",
    url: string,
    body?: unknown,
    { refresh = true }: { refresh?: boolean } = {},
  ) {
    setPending(true);
    setError(undefined);
    const result = await sendJson(method, url, body);
    setPending(false);
    if (!result.ok) {
      setError({ error: result.error, field: result.field });
      return undefined;
    }
    if (refresh) router.refresh();
    return result.data;
  }

  return { run, pending, error, setError };
}
