import { LuStar, LuStarHalf } from "react-icons/lu";

import { ratingLabel } from "@/lib/ratings";

/** A read-only star rating (1–10 half stars), labelled for screen readers. */
export function Stars({
  rating,
  className = "",
}: {
  rating: number;
  className?: string;
}) {
  const full = Math.floor(rating / 2);
  const half = rating % 2 === 1;
  return (
    <span
      role="img"
      aria-label={ratingLabel(rating)}
      className={`inline-flex items-center gap-0.5 text-[#ffd36e] ${className}`}
    >
      {Array.from({ length: full }, (_, index) => (
        <LuStar key={index} aria-hidden="true" className="fill-current" />
      ))}
      {half && <LuStarHalf aria-hidden="true" className="fill-current" />}
    </span>
  );
}
