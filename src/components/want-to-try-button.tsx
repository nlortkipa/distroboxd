"use client";

import { useState } from "react";
import { LuBookmark, LuBookmarkCheck } from "react-icons/lu";

import { useAction } from "./use-action";

export function WantToTryButton({
  distro,
  wanted,
}: {
  distro: string;
  wanted: boolean;
}) {
  const [on, setOn] = useState(wanted);
  const { run, pending, error } = useAction();
  return (
    <span className="grid gap-1">
      <button
        type="button"
        className="secondary-action w-full"
        aria-pressed={on}
        aria-disabled={pending}
        onClick={async () => {
          if (pending) return;
          const next = !on;
          setOn(next);
          if (
            !(await run("POST", "/api/want-to-try", { distro, wanted: next }))
          )
            setOn(!next);
        }}
      >
        {on ? (
          <LuBookmarkCheck aria-hidden="true" />
        ) : (
          <LuBookmark aria-hidden="true" />
        )}
        {on ? "On your want-to-try list" : "Want to try"}
      </button>
      {error && (
        <span role="alert" className="text-sm text-error">
          {error.error}
        </span>
      )}
    </span>
  );
}
