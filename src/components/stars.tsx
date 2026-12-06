/** Letterboxd-style rating: whole stars plus an optional half, read out as a number. */
export function Stars({ rating, className = "" }: { rating: number; className?: string }) {
  const whole = Math.floor(rating);
  const half = rating - whole >= 0.5;
  return (
    <span role="img" aria-label={`${rating} out of 5`} className={`tracking-[0.08em] whitespace-nowrap text-ember ${className}`}>
      {"★".repeat(whole)}
      {half && "½"}
    </span>
  );
}
