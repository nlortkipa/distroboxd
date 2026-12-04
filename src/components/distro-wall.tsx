import type { CSSProperties } from "react";
import { DISTROS } from "@/lib/distros";
import { DistroCover } from "./distro-cover";

const COVERS_PER_COLUMN = 7;

type Variant = "hero" | "panel" | "strip";

/**
 * A tilted wall of distro covers drifting in alternating directions and
 * fading into the page background. Purely decorative.
 */
export function DistroWall({
  variant = "hero",
  columns = 11,
  className = "",
}: {
  variant?: Variant;
  columns?: number;
  className?: string;
}) {
  // 31 distros (a prime) with a step of 3 inside a column and 4 between
  // columns: no cover repeats within a column or in two neighbouring columns.
  const cols = Array.from({ length: columns }, (_, i) =>
    Array.from({ length: COVERS_PER_COLUMN }, (_, j) => DISTROS[(i * 4 + j * 3) % DISTROS.length]),
  );

  return (
    <div aria-hidden="true" className={`distro-wall distro-wall--${variant} ${className}`}>
      <div className="distro-wall__plane">
        {cols.map((col, i) => (
          <div
            key={i}
            className="distro-wall__col"
            data-dir={i % 2 === 0 ? "up" : "down"}
            style={
              {
                "--drift": `${90 + (i % 4) * 14}s`,
                "--delay": `${-((i * 37) % 90)}s`,
              } as CSSProperties
            }
          >
            {[...col, ...col].map((distro, j) => (
              <DistroCover key={`${distro.slug}-${j}`} distro={distro} />
            ))}
          </div>
        ))}
      </div>
      <div className="distro-wall__shade" />
    </div>
  );
}
