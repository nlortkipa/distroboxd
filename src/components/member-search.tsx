import { LuSearch } from "react-icons/lu";

/** A GET form that searches members by username on the activity page. */
export function MemberSearch({ query }: { query: string }) {
  return (
    <form action="/activity" role="search" className="relative mb-4">
      <label htmlFor="member-search" className="sr-only">
        Search members by username
      </label>
      <LuSearch
        aria-hidden="true"
        className="absolute top-1/2 left-3.5 -translate-y-1/2 text-mist"
      />
      <input
        id="member-search"
        name="q"
        type="search"
        defaultValue={query}
        maxLength={24}
        placeholder="Search members"
        autoComplete="off"
        className="text-input !pl-10"
      />
    </form>
  );
}
