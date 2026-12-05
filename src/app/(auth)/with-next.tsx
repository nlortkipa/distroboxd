import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { textLink } from "@/components/ui";
import { authHref } from "@/lib/auth/next-path";
import { nextParam } from "./search-params";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// ?next= is request data, so it streams in after the static shell.

/**
 * A link to another auth page that keeps ?next=. Until ?next= resolves it's
 * plain text, so it can't be followed without it.
 */
export function NextLink({
  href,
  searchParams,
  children,
}: {
  href: string;
  searchParams: SearchParams;
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<span className="font-medium text-fg">{children}</span>}>
      <ResolvedNextLink href={href} searchParams={searchParams}>
        {children}
      </ResolvedNextLink>
    </Suspense>
  );
}

async function ResolvedNextLink({
  href,
  searchParams,
  children,
}: {
  href: string;
  searchParams: SearchParams;
  children: ReactNode;
}) {
  const next = await nextParam(searchParams);
  return (
    <Link href={authHref(href, { next })} className={textLink}>
      {children}
    </Link>
  );
}
