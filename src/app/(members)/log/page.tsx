import { notFound } from "next/navigation";

import { LogForm } from "@/components/log-form";
import { getDb } from "@/lib/db";
import { utcDate } from "@/lib/dates";
import { listDistros } from "@/lib/distros";
import { findOwnLog } from "@/lib/logs";
import { isUuid } from "@/lib/problem";
import { listReviews } from "@/lib/reviews";
import { MemberPage } from "../member-page";

export const metadata = { title: "Log a distro", robots: { index: false } };

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default function LogPage({ searchParams }: PageProps<"/log">) {
  return (
    <MemberPage title={metadata.title} className="max-w-xl">
      {async (user) => {
        const params = await searchParams;
        const entry = first(params.entry);
        const db = await getDb();
        const [distros, log, reviews] = await Promise.all([
          listDistros(db),
          entry && isUuid(entry) ? findOwnLog(db, user.id, entry) : undefined,
          listReviews(db, { authorId: user.id, limit: 1000 }),
        ]);
        if (entry && !log) notFound();
        const options = distros.map(({ slug, name, desktopEnvironments }) => ({
          slug,
          name,
          desktopEnvironments,
        }));
        const today = utcDate(new Date(), 1);
        if (log) {
          return (
            <LogForm
              distros={options}
              entryId={log.id}
              today={today}
              initial={{ ...log, distro: log.distroSlug }}
            />
          );
        }
        const distro = first(params.distro);
        return (
          <LogForm
            distros={options}
            today={today}
            reviewed={reviews.map((review) => review.distro.slug)}
            initial={{
              distro: options.some((option) => option.slug === distro)
                ? distro
                : "",
              startedOn: utcDate(new Date()),
            }}
          />
        );
      }}
    </MemberPage>
  );
}
