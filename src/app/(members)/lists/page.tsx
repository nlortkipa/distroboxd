import Link from "next/link";
import { LuPlus } from "react-icons/lu";

import { ListGrid } from "@/components/list-card";
import { getDb } from "@/lib/db";
import { listLists } from "@/lib/lists";
import { MemberPage } from "../member-page";

export const metadata = { title: "Lists", robots: { index: false } };

export default function ListsPage() {
  return (
    <MemberPage
      title={metadata.title}
      actions={
        <Link href="/lists/new" className="secondary-action">
          <LuPlus aria-hidden="true" /> New list
        </Link>
      }
    >
      {async (user) => {
        const db = await getDb();
        const [mine, others] = await Promise.all([
          listLists(db, { ownerId: user.id }),
          listLists(db, { excludeOwnerId: user.id, nonEmpty: true, limit: 24 }),
        ]);
        return (
          <>
            <section aria-labelledby="my-lists">
              <h2 id="my-lists" className="section-title">
                My lists
              </h2>
              <ListGrid
                lists={mine}
                empty={
                  <>
                    <strong>You have no lists yet</strong>
                    <Link href="/lists/new">Make one</Link>, like “Distros for
                    old laptops” or “My path to Arch”.
                  </>
                }
              />
            </section>
            <section aria-labelledby="recent-lists" className="mt-14">
              <h2 id="recent-lists" className="section-title">
                Recently updated by others
              </h2>
              <ListGrid
                lists={others}
                empty={<>No one else has made a list yet.</>}
              />
            </section>
          </>
        );
      }}
    </MemberPage>
  );
}
