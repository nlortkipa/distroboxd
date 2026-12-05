/** Where to send the user after signing in when there's no safe `next`. */
export const DEFAULT_NEXT = "/";

/** Auth pages redirect signed-in users away, so `next` must never point at one. */
const AUTH_PATHS = ["/sign-in", "/sign-up", "/verify-email"];

// Placeholder origin used only to parse `next` relative to this site.
const BASE = "http://distroboxd.invalid";

/**
 * A `?next=` value that is safe to redirect to: a path on this site, like
 * `/settings?tab=profile`. Anything else falls back to `/`.
 *
 * Rejects absolute URLs (`https://evil.example`), protocol-relative ones
 * (`//evil.example`, `/\evil.example`, which browsers treat as `//`), and
 * control characters, which browsers strip from URLs (`/\t/evil.example`
 * would become `//evil.example`).
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_NEXT;
  if (!isLocalPath(value)) return DEFAULT_NEXT;
  if (/[\u0000-\u001f\u007f]/.test(value)) return DEFAULT_NEXT;

  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return DEFAULT_NEXT;
  }
  // Belt and braces: whatever the string looked like, it must stay on this site.
  if (url.origin !== BASE) return DEFAULT_NEXT;

  // Parsing resolves dot segments, so `/..//evil.example` comes out as
  // `//evil.example`: check the normalised path, not just the input.
  if (!isLocalPath(url.pathname)) return DEFAULT_NEXT;

  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (AUTH_PATHS.includes(path)) return DEFAULT_NEXT;

  return `${url.pathname}${url.search}${url.hash}`;
}

/** Starts with one `/`, so browsers read it as a path on this site. */
function isLocalPath(value: string) {
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\");
}

/**
 * `path` with the given search params, leaving out a `next` that is just the
 * default so links stay clean. `from: "sign-in"` tells /verify-email that no
 * code was just sent.
 */
export function authHref(
  path: string,
  params: { email?: string; next?: string; from?: "sign-in" } = {},
) {
  const search = new URLSearchParams();
  if (params.email) search.set("email", params.email);
  if (params.from) search.set("from", params.from);
  if (params.next && params.next !== DEFAULT_NEXT) search.set("next", params.next);
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}
