"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useId, useRef, useState } from "react";
import { LuUpload } from "react-icons/lu";

import { minimumPasswordLength, usernameHint } from "@/lib/auth-validation";
import { Avatar } from "./avatar";
import { describedBy, ErrorText, Field } from "./form-field";
import { type ActionError, useAction } from "./use-action";

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="grid gap-5 border-t border-white/10 py-8 first:border-t-0 first:pt-0"
    >
      <div>
        <h2 id={id} className="text-xl font-bold tracking-tight">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-mist">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Status({
  error,
  saved,
  known,
}: {
  error?: ActionError;
  saved?: string;
  known: string[];
}) {
  if (error && !known.includes(error.field ?? ""))
    return <ErrorText>{error.error}</ErrorText>;
  if (saved) {
    return (
      <p role="status" className="text-sm text-mist">
        {saved}
      </p>
    );
  }
  return null;
}

const submitClass = "primary-action !min-h-11 justify-self-start";

export function ProfileSettings({
  initial,
  distros,
}: {
  initial: { username: string; bio: string; dailyDriver: string };
  distros: { slug: string; name: string }[];
}) {
  const id = useId();
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState<string>();
  const { run, pending, error } = useAction();
  const fieldError = (field: string) =>
    error?.field === field ? error.error : undefined;
  return (
    <Section title="Profile" description="Shown on your public profile.">
      <form
        className="grid gap-5"
        onSubmit={async (event) => {
          event.preventDefault();
          if (pending) return;
          setSaved(undefined);
          if (await run("POST", "/api/settings/profile", values))
            setSaved("Profile saved.");
        }}
      >
        <Field
          id={`${id}-username`}
          label="Username"
          hint={`${usernameHint}. Your profile moves to the new name.`}
          error={fieldError("username")}
        >
          <input
            {...describedBy(`${id}-username`, fieldError("username"), true)}
            className="text-input"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={24}
            value={values.username}
            onChange={(event) =>
              setValues({ ...values, username: event.target.value })
            }
          />
        </Field>
        <Field
          id={`${id}-bio`}
          label="Bio"
          hint="Up to 300 characters."
          error={fieldError("bio")}
        >
          <textarea
            {...describedBy(`${id}-bio`, fieldError("bio"), true)}
            className="text-input !min-h-20"
            maxLength={300}
            value={values.bio}
            placeholder="Distro hopper since 2009. Currently on a ThinkPad."
            onChange={(event) =>
              setValues({ ...values, bio: event.target.value })
            }
          />
        </Field>
        <Field
          id={`${id}-driver`}
          label="Daily driver"
          error={fieldError("dailyDriver")}
        >
          <select
            {...describedBy(`${id}-driver`, fieldError("dailyDriver"))}
            className="text-input"
            value={values.dailyDriver}
            onChange={(event) =>
              setValues({ ...values, dailyDriver: event.target.value })
            }
          >
            <option value="">None</option>
            {distros.map((distro) => (
              <option key={distro.slug} value={distro.slug}>
                {distro.name}
              </option>
            ))}
          </select>
        </Field>
        <Status
          error={error}
          saved={saved}
          known={["username", "bio", "dailyDriver"]}
        />
        <button type="submit" aria-disabled={pending} className={submitClass}>
          {pending ? "Saving…" : "Save profile"}
        </button>
      </form>
    </Section>
  );
}

/** Crops an image file to a centered square and encodes it small enough to upload. */
async function resizeAvatar(file: File, size = 256): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  bitmap.close();
  const webp = canvas.toDataURL("image/webp", 0.85);
  // Browsers without WebP encoding return PNG; JPEG is smaller.
  return webp.startsWith("data:image/webp")
    ? webp
    : canvas.toDataURL("image/jpeg", 0.85);
}

export function AvatarSettings({
  username,
  avatar,
}: {
  username: string;
  avatar: string | null;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(avatar);
  const [saved, setSaved] = useState<string>();
  const { run, pending, error, setError } = useAction();
  return (
    <Section
      title="Avatar"
      description="A square picture. We crop and shrink it before uploading."
    >
      <div className="flex flex-wrap items-center gap-5">
        <Avatar person={{ username, avatar: preview }} size="xl" />
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            <label
              htmlFor={id}
              className="secondary-action cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-[#e2d7ff]"
            >
              <LuUpload aria-hidden="true" />{" "}
              {pending ? "Uploading…" : "Upload a picture"}
              <input
                ref={input}
                id={id}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                className="sr-only"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file || pending) return;
                  setSaved(undefined);
                  let image: string;
                  try {
                    image = await resizeAvatar(file);
                  } catch {
                    return setError({
                      error: "Couldn’t read that image. Try a PNG or JPEG.",
                    });
                  }
                  if (await run("POST", "/api/settings/avatar", { image })) {
                    setPreview(image);
                    setSaved("Avatar updated.");
                  }
                }}
              />
            </label>
            {preview && (
              <button
                type="button"
                className="secondary-action danger-action"
                aria-disabled={pending}
                onClick={async () => {
                  if (pending) return;
                  setSaved(undefined);
                  if (
                    await run("POST", "/api/settings/avatar", { image: null })
                  ) {
                    setPreview(null);
                    setSaved("Avatar removed.");
                  }
                }}
              >
                Remove
              </button>
            )}
          </div>
          <Status error={error} saved={saved} known={[]} />
        </div>
      </div>
    </Section>
  );
}

export function EmailSettings({
  email,
  pendingEmail,
}: {
  email: string;
  pendingEmail: string | null;
}) {
  const id = useId();
  const [step, setStep] = useState<"idle" | "code">(
    pendingEmail ? "code" : "idle",
  );
  const [target, setTarget] = useState(pendingEmail ?? "");
  const [current, setCurrent] = useState(email);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [saved, setSaved] = useState<string>();
  const { run, pending, error } = useAction();
  const fieldError = (field: string) =>
    error?.field === field ? error.error : undefined;

  return (
    <Section
      title="Email"
      description={
        <>
          You log in with <strong className="text-white">{current}</strong>. We
          send a code to the new address before switching.
        </>
      }
    >
      {step === "idle" ? (
        <form
          className="grid gap-5"
          onSubmit={async (event) => {
            event.preventDefault();
            if (pending) return;
            setSaved(undefined);
            const data = await run(
              "POST",
              "/api/settings/email",
              { email: target, password },
              { refresh: false },
            );
            if (data) {
              setTarget(String(data.email));
              setPassword("");
              setStep("code");
            }
          }}
        >
          <Field
            id={`${id}-email`}
            label="New email"
            error={fieldError("email")}
          >
            <input
              {...describedBy(`${id}-email`, fieldError("email"))}
              type="email"
              className="text-input"
              autoComplete="email"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
            />
          </Field>
          <Field
            id={`${id}-password`}
            label="Current password"
            error={fieldError("password")}
          >
            <input
              {...describedBy(`${id}-password`, fieldError("password"))}
              type="password"
              className="text-input"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          <Status error={error} saved={saved} known={["email", "password"]} />
          <button type="submit" aria-disabled={pending} className={submitClass}>
            {pending ? "Sending code…" : "Send code"}
          </button>
        </form>
      ) : (
        <form
          className="grid gap-5"
          onSubmit={async (event) => {
            event.preventDefault();
            if (pending) return;
            const data = await run("POST", "/api/settings/email/verify", {
              code,
            });
            if (data) {
              setCurrent(String(data.email));
              setCode("");
              setTarget("");
              setStep("idle");
              setSaved("Email changed.");
            }
          }}
        >
          <Field
            id={`${id}-code`}
            label="Code"
            hint={<>Enter the 6-digit code we sent to {target}.</>}
            error={fieldError("code")}
          >
            <input
              {...describedBy(`${id}-code`, fieldError("code"), true)}
              className="text-input tracking-[0.3em] tabular-nums"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, ""))
              }
            />
          </Field>
          <Status error={error} known={["code"]} />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              aria-disabled={pending}
              className="primary-action !min-h-11"
            >
              {pending ? "Checking…" : "Change email"}
            </button>
            <button
              type="button"
              className="secondary-action !min-h-11"
              onClick={() => setStep("idle")}
            >
              Use a different address
            </button>
          </div>
        </form>
      )}
    </Section>
  );
}

export function PasswordSettings() {
  const id = useId();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saved, setSaved] = useState<string>();
  const { run, pending, error } = useAction();
  const fieldError = (field: string) =>
    error?.field === field ? error.error : undefined;
  return (
    <Section
      title="Password"
      description="Changing it logs you out everywhere else."
    >
      <form
        className="grid gap-5"
        onSubmit={async (event) => {
          event.preventDefault();
          if (pending) return;
          setSaved(undefined);
          if (
            await run(
              "POST",
              "/api/settings/password",
              { currentPassword, newPassword },
              { refresh: false },
            )
          ) {
            setCurrentPassword("");
            setNewPassword("");
            setSaved("Password changed.");
          }
        }}
      >
        <input
          type="text"
          name="username"
          autoComplete="username"
          hidden
          readOnly
        />
        <Field
          id={`${id}-current`}
          label="Current password"
          error={fieldError("currentPassword")}
        >
          <input
            {...describedBy(`${id}-current`, fieldError("currentPassword"))}
            type="password"
            className="text-input"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
        </Field>
        <Field
          id={`${id}-new`}
          label="New password"
          hint={`At least ${minimumPasswordLength} characters.`}
          error={fieldError("newPassword")}
        >
          <input
            {...describedBy(`${id}-new`, fieldError("newPassword"), true)}
            type="password"
            className="text-input"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
        </Field>
        <Status
          error={error}
          saved={saved}
          known={["currentPassword", "newPassword"]}
        />
        <button type="submit" aria-disabled={pending} className={submitClass}>
          {pending ? "Saving…" : "Change password"}
        </button>
      </form>
    </Section>
  );
}

export function DeleteAccount() {
  const id = useId();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const { run, pending, error } = useAction();
  return (
    <Section
      title="Delete account"
      description="Deletes your profile, diary, reviews, comments, lists and follows for good. This can’t be undone."
    >
      {!open ? (
        <button
          type="button"
          className="secondary-action danger-action justify-self-start"
          onClick={() => setOpen(true)}
        >
          Delete my account…
        </button>
      ) : (
        <form
          className="grid gap-5"
          onSubmit={async (event) => {
            event.preventDefault();
            if (pending) return;
            if (
              await run(
                "POST",
                "/api/settings/delete-account",
                { password },
                { refresh: false },
              )
            ) {
              router.replace("/");
              router.refresh();
            }
          }}
        >
          <Field
            id={id}
            label="Enter your password to confirm"
            error={error?.field === "password" ? error.error : undefined}
          >
            <input
              {...describedBy(
                id,
                error?.field === "password" ? error.error : undefined,
              )}
              type="password"
              className="text-input"
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          <Status error={error} known={["password"]} />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              aria-disabled={pending}
              className="secondary-action danger-action !min-h-11"
            >
              {pending ? "Deleting…" : "Delete my account forever"}
            </button>
            <button
              type="button"
              className="secondary-action !min-h-11"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </Section>
  );
}
