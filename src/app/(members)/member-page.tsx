import { type ReactNode, Suspense } from "react";

import { RequireMember } from "@/components/member-shell";
import type { SessionUser } from "@/lib/auth/session";
import Loading from "../loading";

/**
 * A page for logged-in members: the member shell, a heading, and the content,
 * which can be a function of the member so it loads their data.
 */
export function MemberPage({
  title,
  className,
  actions,
  children,
}: {
  title: ReactNode;
  className?: string;
  /** Buttons or links beside the heading. */
  actions?: ReactNode;
  children: ReactNode | ((user: SessionUser) => ReactNode | Promise<ReactNode>);
}) {
  return (
    <Suspense fallback={<Loading />}>
      <RequireMember>
        {async (user) => (
          <div className={className ? `mx-auto ${className}` : undefined}>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pt-10 pb-7 sm:pt-14 sm:pb-10">
              <h1 className="text-3xl font-bold tracking-[-0.045em] sm:text-[2.5rem]">
                {title}
              </h1>
              {actions}
            </div>
            {typeof children === "function" ? await children(user) : children}
          </div>
        )}
      </RequireMember>
    </Suspense>
  );
}
