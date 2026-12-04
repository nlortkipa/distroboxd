import type { CSSProperties } from "react";
import { DISTROS } from "@/lib/distros";
import { DistroPoster } from "./distro-poster";

const POSTERS_PER_COLUMN = 7;

type Variant = "hero" | "panel" | "strip";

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
      <div className={`poster-wall__shade poster-wall__shade--${variant}`} />
    </div>
  );
}
