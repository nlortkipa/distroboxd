import { ActivityFeed } from "@/components/activity-feed";
import { MemberSearch } from "@/components/member-search";
import { PeopleList } from "@/components/person-row";
import { Tabs } from "@/components/tabs";
import { listActivity } from "@/lib/activity";
import { getDb } from "@/lib/db";
import { findMembers } from "@/lib/follows";
import { MemberPage } from "../member-page";

export const metadata = { title: "Activity", robots: { index: false } };

export default function ActivityPage({ searchParams }: PageProps<"/activity">) {
  return (
    <MemberPage title={metadata.title} className="max-w-5xl">
      {async (user) => {
        const params = await searchParams;
        const tab = params.feed === "mine" ? "mine" : "following";
        const query = typeof params.q === "string" ? params.q.slice(0, 24) : "";
        const db = await getDb();
        const [items, people] = await Promise.all([
          listActivity(
            db,
            tab === "mine" ? { user: user.id } : { following: user.id },
            50,
          ),
          findMembers(db, user.id, { query, limit: query ? 20 : 6 }),
        ]);
        return (
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div>
              <Tabs
                label="Activity"
                current={tab}
                tabs={[
                  { id: "following", label: "Following", href: "/activity" },
                  { id: "mine", label: "You", href: "/activity?feed=mine" },
                ]}
              />
              <ActivityFeed
                items={items}
                now={new Date()}
                empty={
                  tab === "following" ? (
                    <>
                      <strong>Nothing from people you follow yet</strong>
                      Follow other members to see the distros they log, rate and
                      list.
                    </>
                  ) : (
                    <>
                      <strong>No activity yet</strong>
                      Your logs, reviews, lists and follows show up here.
                    </>
                  )
                }
              />
            </div>
            <aside aria-labelledby="find-people">
              <h2 id="find-people" className="section-title">
                {query ? "Members" : "People to follow"}
              </h2>
              <MemberSearch query={query} />
              <PeopleList
                people={people}
                canFollow
                empty={
                  query ? (
                    <>No members match “{query}”.</>
                  ) : (
                    <>You follow everyone here. Nice.</>
                  )
                }
              />
            </aside>
          </div>
        );
      }}
    </MemberPage>
  );
}
