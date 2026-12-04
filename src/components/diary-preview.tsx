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
export function DiaryPreview() {
  return (
    <figure className="relative">
      <div
        aria-hidden="true"
        className="absolute -inset-10 -z-10 rounded-[3rem] opacity-60 blur-3xl"
        style={{
          background:
            "radial-gradient(50% 50% at 30% 30%, rgb(255 138 31 / 0.16), transparent 70%), radial-gradient(50% 50% at 75% 70%, rgb(63 184 240 / 0.14), transparent 70%)",
        }}
      />
      <div className="overflow-hidden rounded-2xl border border-line bg-panel/90 shadow-2xl shadow-black/60">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-full bg-raised font-display text-lg text-beak"
          >
            t
          </span>
          <div className="min-w-0">
            <p className="font-medium leading-tight">tux&apos;s diary</p>
            <p className="text-sm text-muted">5 distros this year</p>
          </div>
        </div>
        <ol>
          {ENTRIES.map((entry) => (
            <li
              key={entry.release}
              className="grid grid-cols-[2.5rem_2.25rem_minmax(0,1fr)] items-start gap-x-3 border-b border-line/70 px-5 py-4 last:border-b-0 sm:grid-cols-[2.75rem_2.5rem_minmax(0,1fr)] sm:gap-x-4"
            >
              <p className="text-center leading-none">
                <span className="block text-[0.7rem] text-muted">{entry.month}</span>
                <span className="mt-1 block font-display text-2xl tabular-nums">{entry.day}</span>
              </p>
              <DistroPoster distro={getDistro(entry.distro)} thumb />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p className="font-medium">{entry.release}</p>
                  <StarRating value={entry.rating} />
                </div>
                <p className="mt-1 text-sm leading-snug text-muted">{entry.review}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="sr-only">An example diary with five rated distros.</figcaption>
    </figure>
  );
}
