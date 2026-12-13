import Link from "next/link";
import { LuSearch } from "react-icons/lu";

import { type DistroFilters, releaseModelLabels } from "@/lib/distros";

/** Search and filters for the catalog, as a GET form so results have URLs. */
export function DistroFilterForm({
  filters,
  bases,
  desktops,
}: {
  filters: DistroFilters;
  bases: string[];
  desktops: string[];
}) {
  const active = Object.values(filters).some(Boolean);
  const select = (
    name: keyof DistroFilters,
    label: string,
    options: [string, string][],
  ) => (
    <div className="grid gap-1.5">
      <label
        htmlFor={`filter-${name}`}
        className="text-sm font-semibold text-mist"
      >
        {label}
      </label>
      <select
        id={`filter-${name}`}
        name={name}
        defaultValue={filters[name] ?? ""}
        className="text-input"
      >
        <option value="">Any</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
  return (
    <form
      action="/distros"
      role="search"
      aria-label="Distros"
      className="mb-8 grid gap-4"
    >
      <div className="relative">
        <label htmlFor="filter-q" className="sr-only">
          Search distros
        </label>
        <LuSearch
          aria-hidden="true"
          className="absolute top-1/2 left-4 -translate-y-1/2 text-lg text-mist"
        />
        <input
          id="filter-q"
          name="q"
          type="search"
          defaultValue={filters.q}
          maxLength={100}
          placeholder="Search by name, base or description"
          className="text-input !min-h-12 !pl-11"
        />
      </div>
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
        {select(
          "base",
          "Based on",
          bases.map((base) => [base, base]),
        )}
        {select("release", "Release model", Object.entries(releaseModelLabels))}
        {select(
          "desktop",
          "Desktop",
          desktops.map((desktop) => [desktop, desktop]),
        )}
        <div className="flex gap-2">
          <button
            type="submit"
            className="primary-action !min-h-[2.875rem] flex-1"
          >
            Search
          </button>
          {active && (
            <Link
              href="/distros"
              className="secondary-action !min-h-[2.875rem]"
            >
              Clear
            </Link>
          )}
        </div>
      </div>
    </form>
  );
}
