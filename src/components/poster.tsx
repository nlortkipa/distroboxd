import type { CSSProperties } from "react";
import type { Distro } from "@/lib/distros";

type PosterProps = {
  distro: Distro;
  /** "sm" drops the text and keeps only the logo, for thumbnails. */
  size?: "sm" | "md";
  className?: string;
  style?: CSSProperties;
};

/** A film-poster-shaped cover for a distro: brand colors with its official logo. */
export function Poster({ distro, size = "md", className = "", style }: PosterProps) {
  const small = size === "sm";
  const [hi, lo] = distro.colors;

  return (
    <div
      className={`relative isolate aspect-[2/3] overflow-hidden rounded-[6px] shadow-[0_1px_0_rgb(255_255_255/0.14)_inset,0_18px_40px_-18px_rgb(0_0_0/0.8)] ${className}`}
      style={{
        background: `radial-gradient(120% 70% at 50% 30%, color-mix(in oklab, ${hi} 92%, white) 0%, ${hi} 30%, ${lo} 100%)`,
        ...style,
      }}
    >
      {/* Oversized, cropped echo of the mark gives each cover some depth. */}
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="absolute -right-[35%] -bottom-[18%] w-[110%] fill-white/[0.07]"
      >
        <path d={distro.icon.path} />
      </svg>

      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.6),transparent_45%)]" />

      <div className={`relative flex h-full flex-col ${small ? "items-center justify-center p-1.5" : "p-3"}`}>
        {!small && (
          <span className="self-end rounded-full bg-black/30 px-2 py-0.5 text-[11px] font-medium text-white/85 tabular-nums backdrop-blur-sm">
            {distro.year}
          </span>
        )}

        <div className={small ? "w-full" : "grid flex-1 place-items-center"}>
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="fill-white drop-shadow-[0_6px_16px_rgb(0_0_0/0.35)]"
            style={{ width: small ? "62%" : "46%", marginInline: "auto", display: "block" }}
          >
            <path d={distro.icon.path} />
          </svg>
        </div>

        {!small && (
          <div>
            <p
              translate="no"
              className="text-[19px] leading-tight font-semibold tracking-[-0.02em] text-white"
            >
              {distro.name}
            </p>
            <p className="mt-1 text-[11px] text-white/70">
              {distro.base === "Independent" ? "Independent" : `Based on ${distro.base}`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
