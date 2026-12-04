import type { CSSProperties } from "react";
import { DISTROS } from "@/lib/distros";
import { DistroPoster } from "./distro-poster";

const POSTERS_PER_COLUMN = 7;

const SHADES = {
  // Fades the wall into the page so the hero copy sits in shadow.
  hero: [
    "linear-gradient(to bottom, rgb(9 11 15 / 0.8) 0%, rgb(9 11 15 / 0.15) 15%, rgb(9 11 15 / 0.3) 32%, rgb(9 11 15 / 0.9) 58%, var(--color-ink) 78%)",
    "radial-gradient(80% 65% at 0% 100%, rgb(9 11 15 / 0.85) 25%, transparent 75%)",
    "radial-gradient(120% 80% at 50% 10%, transparent 35%, rgb(9 11 15 / 0.9) 100%)",
  ],
  // Side panel on the auth screens: melts into the form column on the left.
  panel: [
    "linear-gradient(to right, var(--color-ink) 0%, rgb(9 11 15 / 0.6) 22%, transparent 55%)",
    "linear-gradient(to top, var(--color-ink) 4%, rgb(9 11 15 / 0.75) 32%, transparent 62%)",
    "linear-gradient(to bottom, rgb(9 11 15 / 0.6) 0%, transparent 25%)",
  ],
  // Short band above the form on small screens.
  strip: [
    "linear-gradient(to bottom, rgb(9 11 15 / 0.75) 0%, rgb(9 11 15 / 0.45) 30%, var(--color-ink) 92%)",
  ],
} as const;

type Variant = keyof typeof SHADES;

/**
 * A tilted wall of distro posters drifting in alternating directions and
 * fading into the page background. Purely decorative.
 */
export function PosterWall({
  variant = "hero",
  columns = 11,
  className = "",
}: {
  variant?: Variant;
  columns?: number;
  className?: string;
}) {
  // 29 distros and a step of 3 inside a column, 4 between columns, means no
  // poster repeats within a column or appears in two neighbouring columns.
  const cols = Array.from({ length: columns }, (_, i) =>
    Array.from(
      { length: POSTERS_PER_COLUMN },
      (_, j) => DISTROS[(i * 4 + j * 3) % DISTROS.length],
    ),
  );

  return (
    <div
      aria-hidden="true"
      className={`poster-wall ${variant === "hero" ? "" : "poster-wall--panel"} ${className}`}
    >
      <div className="poster-wall__plane">
        {cols.map((col, i) => (
          <div
            key={i}
            className="poster-wall__col"
            data-dir={i % 2 === 0 ? "up" : "down"}
            style={
              {
                "--drift": `${90 + (i % 4) * 14}s`,
                "--delay": `${-((i * 37) % 90)}s`,
              } as CSSProperties
            }
          >
            {[...col, ...col].map((distro, j) => (
              <DistroPoster key={`${distro.slug}-${j}`} distro={distro} />
            ))}
          </div>
        ))}
      </div>
      <div
        className="poster-wall__shade"
        style={{ background: SHADES[variant].join(",") }}
      />
    </div>
  );
}
