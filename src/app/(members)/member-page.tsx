import { type ReactNode, Suspense } from "react";

import { RequireMember } from "@/components/member-shell";
import Loading from "../loading";

export function MemberPage({
  title,
  className,
  comingSoon = true,
  children,
}: {
  title: string;
  className?: string;
  comingSoon?: boolean;
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <RequireMember>
        <div className={className ? `mx-auto ${className}` : undefined}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-10 pb-7 sm:pt-14 sm:pb-10">
            <h1 className="text-3xl font-bold tracking-[-0.045em] sm:text-[2.5rem]">
              {title}
            </h1>
            {comingSoon && (
              <span className="rounded-full bg-lavender/10 px-3 py-1 text-sm font-medium text-lavender">
                Coming soon
              </span>
            )}
          </div>
          {children}
        </div>
      </RequireMember>
    </Suspense>
  );
}
