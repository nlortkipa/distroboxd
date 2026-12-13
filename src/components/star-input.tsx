"use client";

import { useId } from "react";
import { LuStar } from "react-icons/lu";

import { maxRating, ratingLabel } from "@/lib/ratings";
import styles from "./star-input.module.css";

/**
 * A half-star rating picker: ten radio buttons drawn as five stars. Arrow keys
 * move half a star at a time. `value` 0 means no rating.
 */
export function StarInput({
  value,
  onChange,
  name = "rating",
  legend = "Rating",
  error,
}: {
  value: number;
  onChange: (value: number) => void;
  name?: string;
  legend?: string;
  error?: string;
}) {
  const id = useId();
  return (
    <fieldset
      className={styles.fieldset}
      aria-describedby={error ? `${id}-error` : undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="flex flex-wrap items-center gap-3">
        <div className={styles.stars}>
          {Array.from({ length: maxRating / 2 }, (_, star) => (
            <span
              key={star}
              className={styles.star}
              data-fill={Math.max(0, Math.min(2, value - star * 2))}
            >
              <LuStar aria-hidden="true" className={styles.empty} />
              <span className={styles.fill} aria-hidden="true">
                <LuStar />
              </span>
              {[1, 2].map((part) => {
                const rating = star * 2 + part;
                return (
                  <label
                    key={part}
                    className={part === 1 ? styles.left : styles.right}
                  >
                    <input
                      type="radio"
                      name={name}
                      value={rating}
                      checked={value === rating}
                      onChange={() => onChange(rating)}
                      className="sr-only"
                    />
                    <span className="sr-only">{ratingLabel(rating)}</span>
                  </label>
                );
              })}
            </span>
          ))}
        </div>
        <span className="min-w-20 text-sm text-mist" aria-hidden="true">
          {value ? ratingLabel(value) : "Not rated"}
        </span>
        {value > 0 && (
          <button
            type="button"
            className="text-sm text-mist underline hover:text-white"
            onClick={() => onChange(0)}
          >
            Clear rating
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}
