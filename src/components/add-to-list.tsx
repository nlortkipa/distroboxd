"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { LuChevronDown, LuLayers, LuPlus } from "react-icons/lu";

import { useAction } from "./use-action";

/** A disclosure with a checkbox per list, to add the distro to or remove it from each. */
export function AddToList({
  distro,
  lists,
}: {
  distro: string;
  lists: { id: string; name: string; included: boolean }[];
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(
    () => new Map(lists.map((list) => [list.id, list.included])),
  );
  const { run, error } = useAction();
  const count = [...state.values()].filter(Boolean).length;

  return (
    <div className="grid gap-2">
      <button
        type="button"
        className="secondary-action w-full"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <LuLayers aria-hidden="true" />
        {count ? `In ${count} of your lists` : "Add to a list"}
        <LuChevronDown
          aria-hidden="true"
          className={open ? "rotate-180" : undefined}
        />
      </button>
      <div
        id={id}
        hidden={!open}
        className="rounded-xl border border-white/10 bg-ink/60 p-2"
      >
        {lists.length === 0 && (
          <p className="px-2 py-1.5 text-sm text-mist">
            You have no lists yet.
          </p>
        )}
        <ul>
          {lists.map((list) => (
            <li key={list.id}>
              <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-white/5">
                <input
                  type="checkbox"
                  className="size-4 accent-lavender"
                  checked={state.get(list.id) ?? false}
                  onChange={async (event) => {
                    const included = event.target.checked;
                    setState(new Map(state).set(list.id, included));
                    const done = await run(
                      "POST",
                      `/api/lists/${list.id}/items`,
                      { distro, included },
                      { refresh: false },
                    );
                    if (!done)
                      setState((current) =>
                        new Map(current).set(list.id, !included),
                      );
                  }}
                />
                <span className="min-w-0 truncate">{list.name}</span>
              </label>
            </li>
          ))}
        </ul>
        <Link
          href={`/lists/new?distro=${encodeURIComponent(distro)}`}
          className="mt-1 flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-lavender hover:bg-white/5"
        >
          <LuPlus aria-hidden="true" /> New list with this distro
        </Link>
        {error && (
          <p role="alert" className="px-2 pt-1 text-sm text-error">
            {error.error}
          </p>
        )}
      </div>
    </div>
  );
}
