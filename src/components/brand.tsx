import Link from "next/link";

// The three circles of the app icon (design/logo/logo.svg), cropped from the
// rounded square and inlined so the mark stays sharp at any size.
function Mark() {
  return (
    <svg
      viewBox="-379 -141 758 282"
      aria-hidden="true"
      focusable="false"
      className="h-[1.2em] w-auto shrink-0"
    >
      <ellipse cx="-237.7" rx="140.3" ry="140" fill="#ff8000" />
      <ellipse cx="237.7" rx="140.3" ry="140" fill="#40bcf4" />
      <ellipse rx="140.3" ry="140" fill="#00e054" />
      <circle r="119" fill="#101820" />
      <path
        fill="#fff"
        d="M-79 89Q-72 53-40 40H40Q72 53 79 89A119 119 0 0 1-79 89Z"
      />
      <g fill="#fff">
        <ellipse cx="-35" cy="-13" rx="31" ry="48" />
        <ellipse cx="35" cy="-13" rx="31" ry="48" />
      </g>
      <g fill="#101820">
        <ellipse cx="-28" cy="-3" rx="13" ry="23" />
        <ellipse cx="28" cy="-3" rx="13" ry="23" />
      </g>
      <path
        fill="#ff8000"
        d="M-74 34C-74 25-54 22-40 13Q0-10 40 13C54 22 74 25 74 34C74 48 27 79 0 79S-74 48-74 34Z"
      />
      <path fill="#101820" d="M-53 36Q0 55 53 36Q0 74-53 36Z" />
      <path
        fill="#fff"
        d="M-118.85-74.4a140.3 140 0 0 0 0 148.8 140.3 140 0 0 0 0-148.8ZM118.85-74.4a140.3 140 0 0 0 0 148.8 140.3 140 0 0 0 0-148.8Z"
      />
    </svg>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="distroboxd home"
      className="inline-flex items-center gap-[0.4em] rounded font-[850] tracking-[-0.055em]"
    >
      <Mark />
      <span className={compact ? "max-[22rem]:sr-only" : undefined}>
        distroboxd
      </span>
    </Link>
  );
}
