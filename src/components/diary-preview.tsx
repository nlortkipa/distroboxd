import { distros, type Distro } from "@/lib/distros";
import { HeartIcon, RehopIcon, ReviewIcon } from "./icons";
import { Poster } from "./poster";
import { Stars } from "./stars";

type Entry = {
  date: string;
  distro: string;
  rating: number;
  liked?: boolean;
  rehop?: boolean;
  review?: boolean;
};

const entries: Entry[] = [
  { date: "2026-11-28", distro: "Omarchy", rating: 4.5, liked: true, review: true },
  { date: "2026-11-02", distro: "NixOS", rating: 4, rehop: true, review: true },
  { date: "2026-10-19", distro: "Fedora", rating: 3.5 },
  { date: "2026-10-03", distro: "Arch Linux", rating: 5, liked: true, rehop: true },
  { date: "2026-09-14", distro: "Ubuntu", rating: 2.5, review: true },
  { date: "2026-09-01", distro: "Gentoo", rating: 3 },
];

const byName = (name: string) => distros.find((d) => d.name === name) as Distro;

// Fixed UTC zone keeps server and client output identical.
const monthFmt = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });
const dayFmt = new Intl.DateTimeFormat("en", { day: "numeric", timeZone: "UTC" });
const yearFmt = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "UTC" });

/** A static example of the diary view, styled like the real thing will be. */
export function DiaryPreview() {
  return (
    <figure className="relative">
      <div className="overflow-hidden rounded-2xl border border-rule bg-ink/70 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)]">
        <div className="flex items-center justify-between border-b border-rule px-5 py-4">
          <p className="font-medium">
            Your diary
          </p>
          <span className="rounded-full border border-rule px-2.5 py-0.5 text-xs font-medium text-haze">Example</span>
        </div>
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Example diary entries</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Day</th>
              <th scope="col">Distro</th>
              <th scope="col">Rating</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, i) => {
              const date = new Date(`${entry.date}T00:00:00Z`);
              const month = monthFmt.format(date);
              // Only the first entry of each month gets the calendar tile.
              const showMonth = i === 0 || entries[i - 1].date.slice(0, 7) !== entry.date.slice(0, 7);
              const distro = byName(entry.distro);
              return (
                <tr key={entry.date} className="border-b border-rule/60 last:border-0">
                  <td className="w-16 py-3 pl-5 align-middle">
                    {showMonth && (
                      <span className="flex w-11 flex-col items-center rounded-md bg-slab py-1 leading-none">
                        <span className="text-[10px] font-semibold text-haze">{yearFmt.format(date)}</span>
                        <span className="text-sm font-semibold">{month}</span>
                      </span>
                    )}
                  </td>
                  <td className="w-12 py-3 pr-3 text-right text-lg font-medium text-haze tabular-nums">
                    {dayFmt.format(date)}
                  </td>
                  <td className="py-3">
                    <span className="flex min-w-0 items-center gap-3">
                      <Poster distro={distro} size="sm" className="w-8 shrink-0" />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span translate="no" className="truncate font-medium text-snow">
                          {distro.name}
                        </span>
                        <Stars rating={entry.rating} className="text-xs sm:hidden" />
                      </span>
                    </span>
                  </td>
                  <td className="hidden py-3 sm:table-cell">
                    <Stars rating={entry.rating} />
                  </td>
                  <td className="py-3 pr-5">
                    <span className="flex items-center justify-end gap-2.5 text-haze">
                      <HeartIcon className={`size-3.5 ${entry.liked ? "text-ember" : "opacity-20"}`} />
                      <RehopIcon className={`size-3.5 ${entry.rehop ? "text-sky" : "opacity-20"}`} />
                      <ReviewIcon className={`size-3.5 ${entry.review ? "text-mist" : "opacity-20"}`} />
                      <span className="sr-only">
                        {[entry.liked && "Liked", entry.rehop && "Reinstalled", entry.review && "Has review"]
                          .filter(Boolean)
                          .join(", ") || "No notes"}
                      </span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <figcaption className="mt-3 text-sm text-haze">This is how your diary will look once you log a few installs.</figcaption>
    </figure>
  );
}
