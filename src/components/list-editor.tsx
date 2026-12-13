"use client";

import { useId, useState } from "react";
import { LuPencil, LuPlus, LuX } from "react-icons/lu";

import { DeleteButton } from "./delete-button";
import { ErrorText } from "./form-field";
import { ListForm } from "./list-form";
import { useAction } from "./use-action";

/** The owner's tools on a list page: rename, add a distro, delete. */
export function ListEditor({
  list,
  available,
}: {
  list: { id: string; name: string; description: string };
  /** Distros not on the list yet. */
  available: { slug: string; name: string }[];
}) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [distro, setDistro] = useState("");
  const { run, pending, error } = useAction();

  if (editing) {
    return (
      <div className="panel mb-8 p-5 sm:p-6">
        <ListForm list={list} onDone={() => setEditing(false)} />
      </div>
    );
  }
  return (
    <div className="mb-8 grid gap-4">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!distro || pending) return;
          if (
            await run("POST", `/api/lists/${list.id}/items`, {
              distro,
              included: true,
            })
          )
            setDistro("");
        }}
      >
        <div className="grid min-w-56 flex-1 gap-2">
          <label htmlFor={id} className="font-semibold">
            Add a distro
          </label>
          <select
            id={id}
            className="text-input"
            value={distro}
            onChange={(event) => setDistro(event.target.value)}
          >
            <option value="">Choose a distro…</option>
            {available.map((option) => (
              <option key={option.slug} value={option.slug}>
                {option.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="primary-action !min-h-[2.875rem]"
          aria-disabled={pending || !distro}
        >
          <LuPlus aria-hidden="true" /> Add
        </button>
      </form>
      {error && <ErrorText>{error.error}</ErrorText>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="secondary-action"
          onClick={() => setEditing(true)}
        >
          <LuPencil aria-hidden="true" /> Edit name and description
        </button>
        <DeleteButton
          url={`/api/lists/${list.id}`}
          label="Delete list"
          redirectTo="/lists"
        />
      </div>
    </div>
  );
}

export function RemoveFromList({
  listId,
  distro,
  name,
}: {
  listId: string;
  distro: string;
  name: string;
}) {
  const { run, pending, error } = useAction();
  return (
    <>
      <button
        type="button"
        aria-label={`Remove ${name} from this list`}
        aria-disabled={pending}
        className="absolute top-2 right-2 z-10 grid size-8 place-items-center rounded-full bg-ink/80 text-white hover:bg-ink"
        onClick={() => {
          if (!pending)
            void run("POST", `/api/lists/${listId}/items`, {
              distro,
              included: false,
            });
        }}
      >
        <LuX aria-hidden="true" />
      </button>
      {error && (
        <span role="alert" className="mt-1 block text-sm text-error">
          {error.error}
        </span>
      )}
    </>
  );
}
