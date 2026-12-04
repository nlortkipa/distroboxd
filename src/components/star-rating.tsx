import { StarIcon } from "./icons";

/** Read-only star rating out of five, with half stars. */
export function StarRating({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={`${value} out of 5 stars`}
      className={`inline-flex shrink-0 gap-px text-[0.95rem] ${className}`}
    >
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-block size-[1em]">
            <StarIcon className="absolute inset-0 text-line-strong" />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <StarIcon className="text-ember" />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
