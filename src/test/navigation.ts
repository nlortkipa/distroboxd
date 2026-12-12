import { vi } from "vitest";

/**
 * Stand-in for `next/navigation` in component tests, which render outside the
 * App Router. Use it with
 * `vi.mock("next/navigation", () => import("@/test/navigation"))`.
 */
export const router = {
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  prefetch: vi.fn(),
};

let params = new URLSearchParams();

export function setSearchParams(init: Record<string, string>) {
  params = new URLSearchParams(init);
}

export const useRouter = () => router;
export const useSearchParams = () => params;
export const usePathname = () => "/";

/**
 * Replaces `fetch` with one that answers every call with `body`. The answer is
 * a minimal stand-in for `Response`, so it works under fake timers too.
 */
export function mockFetch(status: number, body: unknown = {}) {
  const fetch = vi.fn<typeof globalThis.fetch>(
    async () =>
      ({
        ok: status >= 200 && status < 300,
        status,
        json: async () => {
          if (status === 204) throw new SyntaxError("No content");
          return body;
        },
      }) as Response,
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

export function resetNavigation() {
  for (const fn of Object.values(router)) fn.mockReset();
  params = new URLSearchParams();
  vi.unstubAllGlobals();
}
