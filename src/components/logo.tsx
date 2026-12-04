import Link from "next/link";

/** `imgClassName` can resize the mark per breakpoint; keep `w-auto` with a CSS height. */
export function LogoLink({ height = 30, imgClassName }: { height?: number; imgClassName?: string }) {
  return (
    <Link href="/" className="inline-flex h-11 shrink-0 items-center rounded-md" aria-label="distroboxd home">
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG logo */}
      <img
        src="/horizontal-dark.svg"
        alt=""
        width={Math.round((height * 330) / 60)}
        height={height}
        className={imgClassName}
      />
    </Link>
  );
}
