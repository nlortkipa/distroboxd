"use client";

import { useState } from "react";
import { LuUserCheck, LuUserPlus } from "react-icons/lu";

import { useAction } from "./use-action";

export function FollowButton({
  username,
  following,
}: {
  username: string;
  following: boolean;
}) {
  const [on, setOn] = useState(following);
  const { run, pending, error } = useAction();
  return (
    <span className="inline-grid gap-1">
      <button
        type="button"
        className={
          on
            ? "secondary-action"
            : "primary-action !min-h-10 !rounded-[0.625rem] !px-4 !py-2 text-[0.9375rem]"
        }
        aria-label={`${on ? "Following" : "Follow"} ${username}`}
        aria-pressed={on}
        aria-disabled={pending}
        onClick={async () => {
          if (pending) return;
          const next = !on;
          setOn(next);
          if (
            !(await run("POST", "/api/follows", { username, following: next }))
          )
            setOn(!next);
        }}
      >
        {on ? (
          <LuUserCheck aria-hidden="true" />
        ) : (
          <LuUserPlus aria-hidden="true" />
        )}
        {on ? "Following" : "Follow"}
      </button>
      {error && (
        <span role="alert" className="text-sm text-error">
          {error.error}
        </span>
      )}
    </span>
  );
}
