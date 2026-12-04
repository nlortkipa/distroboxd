import Link from "next/link";

export function LogoLink({ height = 30 }: { height?: number }) {
  return (
    <Link href="/" className="inline-flex h-11 shrink-0 items-center rounded-md" aria-label="distroboxd home">
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG logo */}
      <img
        src="/horizontal-dark.svg"
        alt=""
        width={Math.round((height * 330) / 60)}
        height={height}
      />
    </Link>
  );
}
