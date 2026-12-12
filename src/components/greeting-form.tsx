"use client";

import { useState, type FormEvent } from "react";

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

/** Sends the name to POST /api/greet and shows the server's reply. */
export function GreetingForm() {
  const [name, setName] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({ kind: "loading" });

    try {
      const response = await fetch("/api/greet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data: { message?: string; error?: string } = await response.json();

      if (response.ok && data.message) {
        setStatus({ kind: "success", message: data.message });
      } else {
        setStatus({
          kind: "error",
          message: data.error ?? "Something went wrong.",
        });
      }
    } catch {
      setStatus({ kind: "error", message: "Could not reach the server." });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3">
      <label htmlFor="name" className="text-sm font-medium">
        Your name
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="name"
          name="name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            // An error is about the old input; editing makes it stale.
            if (status.kind === "error") setStatus({ kind: "idle" });
          }}
          placeholder="Ada"
          autoComplete="given-name"
          className="h-11 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100"
        />
        <button
          type="submit"
          disabled={status.kind === "loading"}
          className="h-11 rounded-lg bg-foreground px-5 font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {status.kind === "loading" ? "Sending…" : "Say hello"}
        </button>
      </div>
      <p
        role="status"
        aria-live="polite"
        className={
          status.kind === "error"
            ? "min-h-6 text-sm text-red-600 dark:text-red-400"
            : "min-h-6 text-sm text-zinc-600 dark:text-zinc-400"
        }
      >
        {status.kind === "success" || status.kind === "error"
          ? status.message
          : null}
      </p>
    </form>
  );
}
