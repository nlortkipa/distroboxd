"use client";

import { useId, useState } from "react";

import { reviewMaxLength } from "@/lib/review-limits";
import { DeleteButton } from "./delete-button";
import { describedBy, ErrorText, Field } from "./form-field";
import { StarInput } from "./star-input";
import { Stars } from "./stars";
import { useAction } from "./use-action";

/** Rate and review a distro, or edit or delete your earlier review. */
export function ReviewEditor({
  distro,
  distroName,
  review,
}: {
  distro: string;
  distroName: string;
  review?: { id: string; rating: number; body: string };
}) {
  const id = useId();
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [body, setBody] = useState(review?.body ?? "");
  const [editing, setEditing] = useState(!review);
  const [saved, setSaved] = useState(false);
  const { run, pending, error, setError } = useAction();

  if (review && !editing) {
    return (
      <div className="grid gap-4">
        <p className="flex flex-wrap items-center gap-2 text-mist">
          You rated it <Stars rating={review.rating} />
        </p>
        {review.body && (
          <p className="line-clamp-3 whitespace-pre-line text-[#dcdde9]">
            {review.body}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="secondary-action"
            onClick={() => setEditing(true)}
          >
            Edit your review
          </button>
          <DeleteButton
            url={`/api/reviews/${review.id}`}
            label="Delete review"
          />
        </div>
      </div>
    );
  }

  return (
    <form
      className="grid gap-5"
      aria-label={`Review ${distroName}`}
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        setSaved(false);
        if (!rating)
          return setError({
            error: "Choose a star rating first.",
            field: "rating",
          });
        const done = await run("POST", "/api/reviews", {
          distro,
          rating,
          body,
        });
        if (done) {
          setSaved(true);
          if (review) setEditing(false);
        }
      }}
    >
      <StarInput
        value={rating}
        onChange={setRating}
        legend="Your rating"
        error={error?.field === "rating" ? error.error : undefined}
      />
      <Field
        id={id}
        label="Review (optional)"
        hint={`Up to ${reviewMaxLength.toLocaleString("en")} characters.`}
        error={error?.field === "body" ? error.error : undefined}
      >
        <textarea
          {...describedBy(
            id,
            error?.field === "body" ? error.error : undefined,
            true,
          )}
          className="text-input"
          value={body}
          maxLength={reviewMaxLength}
          placeholder={`What was it like to use ${distroName}?`}
          onChange={(event) => setBody(event.target.value)}
        />
      </Field>
      {error && !["rating", "body"].includes(error.field ?? "") && (
        <ErrorText>{error.error}</ErrorText>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          aria-disabled={pending}
          className="primary-action !min-h-11"
        >
          {pending ? "Saving…" : review ? "Save changes" : "Post"}
        </button>
        {review && (
          <button
            type="button"
            className="secondary-action"
            onClick={() => setEditing(false)}
          >
            Cancel
          </button>
        )}
        {saved && (
          <p role="status" className="text-sm text-mist">
            Saved.
          </p>
        )}
      </div>
    </form>
  );
}
