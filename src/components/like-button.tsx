"use client";

import { useState } from "react";
import { LuHeart } from "react-icons/lu";

import { useAction } from "./use-action";

/** Likes a review. Without `canLike` (logged out or your own review) it only shows the count. */
export function LikeButton({
  reviewId,
  liked,
  likes,
  canLike,
}: {
  reviewId: string;
  liked: boolean;
  likes: number;
  canLike: boolean;
}) {
  const [state, setState] = useState({ liked, likes });
  const { run, pending, error } = useAction();
  const label = `${state.likes} like${state.likes === 1 ? "" : "s"}`;
  if (!canLike) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-mist">
        <LuHeart aria-hidden="true" /> {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        aria-pressed={state.liked}
        aria-disabled={pending}
        aria-label={`Like review, ${label}`}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm text-mist hover:bg-white/5 hover:text-white aria-pressed:text-[#ff8fb1]"
        onClick={async () => {
          if (pending) return;
          const previous = state;
          const next = !state.liked;
          setState({ liked: next, likes: state.likes + (next ? 1 : -1) });
          const data = await run(
            "POST",
            `/api/reviews/${reviewId}/like`,
            { liked: next },
            { refresh: false },
          );
          if (!data) setState(previous);
          else
            setState({ liked: Boolean(data.liked), likes: Number(data.likes) });
        }}
      >
        <LuHeart
          aria-hidden="true"
          className={state.liked ? "fill-current" : undefined}
        />
        <span aria-hidden="true">{label}</span>
      </button>
      {error && (
        <span role="alert" className="text-sm text-error">
          {error.error}
        </span>
      )}
    </span>
  );
}
