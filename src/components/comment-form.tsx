"use client";

import { useId, useState } from "react";

import { commentMaxLength } from "@/lib/review-limits";
import { describedBy, Field } from "./form-field";
import { useAction } from "./use-action";

export function CommentForm({ reviewId }: { reviewId: string }) {
  const id = useId();
  const [body, setBody] = useState("");
  const { run, pending, error, setError } = useAction();
  return (
    <form
      className="grid gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        if (!body.trim())
          return setError({ error: "Write a comment first.", field: "body" });
        if (await run("POST", `/api/reviews/${reviewId}/comments`, { body }))
          setBody("");
      }}
    >
      <Field id={id} label="Add a comment" error={error?.error}>
        <textarea
          {...describedBy(id, error?.error)}
          className="text-input !min-h-20"
          value={body}
          maxLength={commentMaxLength}
          onChange={(event) => setBody(event.target.value)}
        />
      </Field>
      <div>
        <button
          type="submit"
          aria-disabled={pending}
          className="primary-action !min-h-10 !rounded-[0.625rem] !px-4 !py-2 text-[0.9375rem]"
        >
          {pending ? "Posting…" : "Post comment"}
        </button>
      </div>
    </form>
  );
}
