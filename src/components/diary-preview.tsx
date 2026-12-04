import { getDistro } from "@/lib/distros";
import { DistroPoster } from "./distro-poster";
import { StarRating } from "./star-rating";

const ENTRIES = [
  {
    month: "Nov",
    day: "28",
    distro: "fedora",
    release: "Fedora 41",
    rating: 4.5,
    review: "The fingerprint reader worked on first boot. I didn't know that was allowed.",
  },
  {
    month: "Oct",
    day: "03",
    distro: "nixos",
    release: "NixOS 24.05",
    rating: 3.5,
    review: "My whole system lives in one file now. Writing that file took a month.",
  },
  {
    month: "Aug",
    day: "19",
    distro: "arch",
    release: "Arch Linux",
    rating: 4,
    review: "Installed it by hand, twice. Learned more in a weekend than in a year of clicking Next.",
  },
  {
    month: "Jun",
    day: "11",
    distro: "debian",
    release: "Debian 12",
    rating: 4,
    review: "Nothing happened for six months. That was the point.",
  },
  {
    month: "Mar",
    day: "30",
    distro: "gentoo",
    release: "Gentoo",
    rating: 2.5,
    review: "Compiled Firefox overnight. Worth it for the story alone.",
  },
] as const;

/** Static mock of a user's diary, shown on the landing page. */
export function DiaryPreview({ className = "" }: { className?: string }) {
  return (
    <figure className={`relative ${className}`}>
      <div className="overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_40px_80px_-40px_rgb(0_0_0/0.8)]">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4 sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG avatar */}
          <img src="/icon.svg" alt="" width={40} height={40} className="size-10 rounded-full" />
          <div className="min-w-0 flex-1">
            <p className="leading-tight font-semibold">tux</p>
            <p className="text-sm leading-tight text-muted">5 distros this year</p>
          </div>
          <span className="rounded-full border border-line-strong px-2.5 py-1 text-xs font-medium text-muted">
            Example
          </span>
        </div>
        <ol>
          {ENTRIES.map((entry) => (
            <li
              key={entry.release}
              className="grid grid-cols-[2.25rem_2.25rem_minmax(0,1fr)] items-start gap-x-3.5 border-b border-line/70 px-5 py-4 last:border-b-0 sm:grid-cols-[2.5rem_2.5rem_minmax(0,1fr)] sm:gap-x-4 sm:px-6"
            >
              <p className="pt-0.5 text-center leading-none">
                <span className="block text-[0.7rem] text-muted">{entry.month}</span>
                <span className="font-billing mt-1 block text-2xl">{entry.day}</span>
              </p>
              <DistroPoster distro={getDistro(entry.distro)} thumb />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p className="font-semibold">{entry.release}</p>
                  <StarRating value={entry.rating} />
                </div>
                <p className="mt-1 text-[0.9375rem] leading-snug text-muted">{entry.review}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="sr-only">An example diary with five rated distros.</figcaption>
    </figure>
  );
}
