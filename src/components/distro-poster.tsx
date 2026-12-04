import type { CSSProperties } from "react";
import type { Distro } from "@/lib/distros";

type PosterStyle = CSSProperties & Record<`--${string}`, string>;

export function DistroPoster({
  distro,
  thumb = false,
  className = "",
}: {
  distro: Distro;
  /** Small, text-free variant used next to diary entries. */
  thumb?: boolean;
  className?: string;
}) {
  const { bg, a, b, fg } = distro.colors;
  const style: PosterStyle = { "--bg": bg, "--a": a, "--b": b };
  if (fg) style["--fg"] = fg;

  return (
    <div
      className={`poster poster--${distro.motif} ${thumb ? "poster--thumb" : ""} ${className}`}
      style={style}
    >
      <div className="poster__art">
        {distro.motif === "glyph" && (
          <span className="poster__glyph">{distro.name[0]}</span>
        )}
      </div>
      {!thumb && (
        <>
          <span className="poster__year">{distro.year}</span>
          <span className="poster__title font-display">{distro.name}</span>
        </>
      )}
    </div>
  );
}
