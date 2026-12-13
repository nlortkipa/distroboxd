"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { reviewMaxLength } from "@/lib/review-limits";
import { describedBy, ErrorText, Field } from "./form-field";
import { StarInput } from "./star-input";
import { useAction } from "./use-action";

export type LogFormDistro = {
  slug: string;
  name: string;
  desktopEnvironments: string[];
};

export type LogFormValues = {
  distro: string;
  startedOn: string;
  endedOn: string | null;
  version: string;
  desktopEnvironment: string;
  hardware: string;
  notes: string;
};

const blank: LogFormValues = {
  distro: "",
  startedOn: "",
  endedOn: null,
  version: "",
  desktopEnvironment: "",
  hardware: "",
  notes: "",
};

/**
 * Logs a distro, or edits a diary entry when `entryId` is given. New logs can
 * also rate and review the distro.
 */
export function LogForm({
  distros,
  initial,
  entryId,
  today,
  reviewed = [],
}: {
  distros: LogFormDistro[];
  initial?: Partial<LogFormValues>;
  entryId?: string;
  /** Today's date, "YYYY-MM-DD", for the date pickers' maximum. */
  today: string;
  /** Slugs of distros the member has already rated, to warn about replacing it. */
  reviewed?: string[];
}) {
  const id = useId();
  const router = useRouter();
  const [values, setValues] = useState<LogFormValues>({ ...blank, ...initial });
  const [current, setCurrent] = useState(initial?.endedOn == null);
  const [dailyDriver, setDailyDriver] = useState(false);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const { run, pending, error, setError } = useAction();
  const distro = distros.find((option) => option.slug === values.distro);
  const set =
    (key: keyof LogFormValues) => (event: { target: { value: string } }) =>
      setValues({ ...values, [key]: event.target.value });
  const fieldError = (field: string) =>
    error?.field === field ? error.error : undefined;
  const known = [
    "distro",
    "startedOn",
    "endedOn",
    "version",
    "desktopEnvironment",
    "hardware",
    "notes",
    "rating",
    "body",
  ];

  return (
    <form
      className="grid gap-6"
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        if (!values.distro)
          return setError({ error: "Choose a distro.", field: "distro" });
        if (!values.startedOn)
          return setError({
            error: "Enter the date you started using it.",
            field: "startedOn",
          });
        const body = {
          ...values,
          endedOn: current ? null : values.endedOn || null,
          dailyDriver,
          ...(entryId
            ? {}
            : {
                rating: rating || undefined,
                review: rating ? review : undefined,
              }),
        };
        const done = entryId
          ? await run("PATCH", `/api/logs/${entryId}`, body, { refresh: false })
          : await run("POST", "/api/logs", body, { refresh: false });
        if (done) {
          router.push("/diary");
          router.refresh();
        }
      }}
    >
      <Field id={`${id}-distro`} label="Distro" error={fieldError("distro")}>
        <select
          {...describedBy(`${id}-distro`, fieldError("distro"))}
          className="text-input"
          value={values.distro}
          onChange={set("distro")}
          required
        >
          <option value="">Choose a distro…</option>
          {distros.map((option) => (
            <option key={option.slug} value={option.slug}>
              {option.name}
            </option>
          ))}
        </select>
      </Field>

      <fieldset className="grid gap-4">
        <legend className="mb-2 font-semibold">Dates used</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id={`${id}-start`}
            label={
              <span className="text-sm font-medium text-mist">Started</span>
            }
            error={fieldError("startedOn")}
          >
            <input
              {...describedBy(`${id}-start`, fieldError("startedOn"))}
              type="date"
              className="text-input"
              max={today}
              value={values.startedOn}
              onChange={set("startedOn")}
              required
            />
          </Field>
          <Field
            id={`${id}-end`}
            label={
              <span className="text-sm font-medium text-mist">Stopped</span>
            }
            error={fieldError("endedOn")}
          >
            <input
              {...describedBy(`${id}-end`, fieldError("endedOn"))}
              type="date"
              className="text-input disabled:opacity-50"
              min={values.startedOn || undefined}
              max={today}
              disabled={current}
              value={current ? "" : (values.endedOn ?? "")}
              onChange={set("endedOn")}
            />
          </Field>
        </div>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            className="size-4 accent-lavender"
            checked={current}
            onChange={(event) => setCurrent(event.target.checked)}
          />
          I still use it
        </label>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            className="size-4 accent-lavender"
            checked={dailyDriver}
            onChange={(event) => setDailyDriver(event.target.checked)}
          />
          Show it as my daily driver on my profile
        </label>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-2 font-semibold">Setup</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id={`${id}-version`}
            label={
              <span className="text-sm font-medium text-mist">Version</span>
            }
            error={fieldError("version")}
          >
            <input
              {...describedBy(`${id}-version`, fieldError("version"))}
              className="text-input"
              placeholder="e.g. 24.04 LTS"
              maxLength={40}
              value={values.version}
              onChange={set("version")}
            />
          </Field>
          <Field
            id={`${id}-desktop`}
            label={
              <span className="text-sm font-medium text-mist">
                Desktop environment
              </span>
            }
            error={fieldError("desktopEnvironment")}
          >
            <input
              {...describedBy(
                `${id}-desktop`,
                fieldError("desktopEnvironment"),
              )}
              className="text-input"
              list={`${id}-desktops`}
              placeholder={distro?.desktopEnvironments[0] ?? "e.g. KDE Plasma"}
              maxLength={60}
              value={values.desktopEnvironment}
              onChange={set("desktopEnvironment")}
            />
            <datalist id={`${id}-desktops`}>
              {(distro?.desktopEnvironments ?? []).map((desktop) => (
                <option key={desktop} value={desktop} />
              ))}
            </datalist>
          </Field>
        </div>
        <Field
          id={`${id}-hardware`}
          label={
            <span className="text-sm font-medium text-mist">Hardware</span>
          }
          error={fieldError("hardware")}
        >
          <input
            {...describedBy(`${id}-hardware`, fieldError("hardware"))}
            className="text-input"
            placeholder="e.g. ThinkPad X1 Carbon Gen 9, 16 GB"
            maxLength={200}
            value={values.hardware}
            onChange={set("hardware")}
          />
        </Field>
        <Field
          id={`${id}-notes`}
          label={<span className="text-sm font-medium text-mist">Notes</span>}
          error={fieldError("notes")}
        >
          <textarea
            {...describedBy(`${id}-notes`, fieldError("notes"))}
            className="text-input"
            placeholder="Why you switched, what broke, what you loved"
            maxLength={2000}
            value={values.notes}
            onChange={set("notes")}
          />
        </Field>
      </fieldset>

      {!entryId && (
        <fieldset className="grid gap-4">
          <legend className="mb-2 font-semibold">Rating and review</legend>
          <StarInput
            value={rating}
            onChange={setRating}
            legend="Rating (optional)"
            error={fieldError("rating")}
          />
          {values.distro && reviewed.includes(values.distro) && rating > 0 && (
            <p className="text-sm text-mist">
              This replaces your earlier rating and review of {distro?.name}.
            </p>
          )}
          {rating > 0 && (
            <Field
              id={`${id}-review`}
              label={
                <span className="text-sm font-medium text-mist">
                  Review (optional)
                </span>
              }
              error={fieldError("body")}
            >
              <textarea
                {...describedBy(`${id}-review`, fieldError("body"))}
                className="text-input"
                maxLength={reviewMaxLength}
                value={review}
                onChange={(event) => setReview(event.target.value)}
              />
            </Field>
          )}
        </fieldset>
      )}

      {error && !known.includes(error.field ?? "") && (
        <ErrorText>{error.error}</ErrorText>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          aria-disabled={pending}
          className="primary-action"
        >
          {pending ? "Saving…" : entryId ? "Save changes" : "Save to diary"}
        </button>
        <button
          type="button"
          className="secondary-action !min-h-[3.125rem]"
          onClick={() => router.back()}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
