"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { describedBy, ErrorText, Field } from "./form-field";
import { useAction } from "./use-action";

/** Creates a list (optionally with a first distro), or renames one when `list` is given. */
export function ListForm({
  list,
  distro,
  onDone,
}: {
  list?: { id: string; name: string; description: string };
  distro?: { slug: string; name: string };
  onDone?: () => void;
}) {
  const id = useId();
  const router = useRouter();
  const [name, setName] = useState(list?.name ?? "");
  const [description, setDescription] = useState(list?.description ?? "");
  const { run, pending, error, setError } = useAction();
  const fieldError = (field: string) =>
    error?.field === field ? error.error : undefined;

  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        if (!name.trim())
          return setError({ error: "Enter a name.", field: "name" });
        if (list) {
          if (
            await run("PATCH", `/api/lists/${list.id}`, { name, description })
          )
            onDone?.();
          return;
        }
        const data = await run(
          "POST",
          "/api/lists",
          { name, description, distro: distro?.slug },
          { refresh: false },
        );
        if (data) router.push(`/lists/${String(data.id)}`);
      }}
    >
      {distro && (
        <p className="text-mist">
          The list starts with {distro.name}. You can add more distros after.
        </p>
      )}
      <Field id={`${id}-name`} label="Name" error={fieldError("name")}>
        <input
          {...describedBy(`${id}-name`, fieldError("name"))}
          className="text-input"
          value={name}
          maxLength={80}
          required
          placeholder="e.g. Distros for old laptops"
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <Field
        id={`${id}-description`}
        label="Description (optional)"
        error={fieldError("description")}
      >
        <textarea
          {...describedBy(`${id}-description`, fieldError("description"))}
          className="text-input"
          value={description}
          maxLength={1000}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>
      {error && !["name", "description"].includes(error.field ?? "") && (
        <ErrorText>{error.error}</ErrorText>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          aria-disabled={pending}
          className="primary-action !min-h-11"
        >
          {pending ? "Saving…" : list ? "Save changes" : "Create list"}
        </button>
        <button
          type="button"
          className="secondary-action !min-h-11"
          onClick={() => (onDone ? onDone() : router.back())}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
