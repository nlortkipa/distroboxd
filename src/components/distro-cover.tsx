import type { CSSProperties } from "react";
import type { Distro } from "@/lib/distros";

/** The distro's logo from the shared sprite, drawn in `currentColor`. */
export function DistroLogo({ slug, className = "" }: { slug: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <use href={`/distro-logos.svg#${slug}`} />
    </svg>
  );
}

/**
 * A distro's cover: its logo in the project's colour on a dark tile tinted
 * with the same colour. Decorative; the name is always given nearby in text.
 */
export function DistroCover({
  distro,
  thumb = false,
  className = "",
}: {
  distro: Distro;
  /** Small, square, logo-only variant used next to diary entries. */
  thumb?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`distro-cover ${thumb ? "distro-cover--thumb" : ""} ${className}`}
      style={{ "--brand": distro.color } as CSSProperties}
    >
      <DistroLogo slug={distro.slug} className="distro-cover__logo" />
      {!thumb && (
        <>
          <span className="distro-cover__year">{distro.year}</span>
          <span className="distro-cover__name">{distro.name}</span>
        </>
      )}
    </div>
  );
}
