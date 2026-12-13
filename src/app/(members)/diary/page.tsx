import Link from "next/link";
import { LuPencil, LuPlus } from "react-icons/lu";

import { DeleteButton } from "@/components/delete-button";
import { DistroCover } from "@/components/distro-cover";
import { EmptyState } from "@/components/review-card";
import { getDb } from "@/lib/db";
import { formatDay } from "@/lib/dates";
import { listLogs } from "@/lib/logs";
import { MemberPage } from "../member-page";

export const metadata = { title: "My diary", robots: { index: false } };

export default function DiaryPage() {
  return (
    <MemberPage
      title={metadata.title}
      className="max-w-3xl"
      actions={
        <Link href="/log" className="secondary-action">
          <LuPlus aria-hidden="true" /> Log a distro
        </Link>
      }
    >
      {async (user) => {
        const logs = await listLogs(await getDb(), user.id);
        if (logs.length === 0) {
          return (
            <EmptyState>
              <strong>Your diary is empty</strong>
              <Link href="/log">Log the first distro you’ve used</Link>, with
              when you ran it and on what.
            </EmptyState>
          );
        }
        const years = Map.groupBy(logs, (log) => log.startedOn.slice(0, 4));
        return (
          <div className="grid gap-10">
            {[...years].map(([year, entries]) => (
              <section key={year} aria-labelledby={`year-${year}`}>
                <h2 id={`year-${year}`} className="section-title">
                  {year}
                </h2>
                <ul className="divide-y divide-white/10">
                  {entries.map((log) => (
                    <li
                      key={log.id}
                      className="grid grid-cols-[3.5rem_1fr] gap-4 py-4 sm:grid-cols-[4.5rem_1fr_auto]"
                    >
                      <Link
                        href={`/distros/${log.distro.slug}`}
                        aria-hidden="true"
                        tabIndex={-1}
                        className="relative block aspect-[4/5] overflow-hidden rounded-lg border border-white/15"
                      >
                        <DistroCover
                          slug={log.distro.slug}
                          logo={log.distro.logo}
                        />
                      </Link>
                      <div className="min-w-0">
                        <h3 className="font-bold tracking-tight">
                          <Link
                            href={`/distros/${log.distro.slug}`}
                            className="hover:text-lavender"
                          >
                            {log.distro.name}
                          </Link>{" "}
                          {log.version && (
                            <span className="font-medium text-mist">
                              {log.version}
                            </span>
                          )}
                        </h3>
                        <p className="text-sm text-mist">
                          {formatDay(log.startedOn)} –{" "}
                          {log.endedOn ? (
                            formatDay(log.endedOn)
                          ) : (
                            <span className="font-semibold text-lavender">
                              still using
                            </span>
                          )}
                        </p>
                        {(log.desktopEnvironment || log.hardware) && (
                          <p className="mt-1 text-sm text-mist">
                            {[log.desktopEnvironment, log.hardware]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                        {log.notes && (
                          <p className="mt-2 whitespace-pre-line text-[#dcdde9]">
                            {log.notes}
                          </p>
                        )}
                      </div>
                      <div className="col-span-full flex flex-wrap items-start gap-2 sm:col-span-1">
                        <Link
                          href={`/log?entry=${log.id}`}
                          aria-label={`Edit ${log.distro.name} entry`}
                          className="secondary-action !min-h-8 !px-2.5 !py-1 text-sm"
                        >
                          <LuPencil aria-hidden="true" /> Edit
                        </Link>
                        <DeleteButton
                          url={`/api/logs/${log.id}`}
                          label="Delete"
                          accessibleLabel={`Delete ${log.distro.name} entry`}
                          compact
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        );
      }}
    </MemberPage>
  );
}
