import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { DistroCover } from "@/components/distro-cover";
import { ListGrid } from "@/components/list-card";
import { ProfileHeader } from "@/components/profile-header";
import { EmptyState, ReviewList } from "@/components/review-card";
import { SiteShell } from "@/components/site-shell";
import { getDb } from "@/lib/db";
import { listLists } from "@/lib/lists";
import { loggedDistros } from "@/lib/profiles";
import { listReviews } from "@/lib/reviews";
import { getProfilePage } from "./profile-data";

export async function generateMetadata({
  params,
}: PageProps<"/u/[username]">): Promise<Metadata> {
  const { profile } = await getProfilePage((await params).username);
  if (!profile) return {};
  return {
    title: profile.username,
    description:
      profile.bio || `${profile.username}’s Linux distro diary on distroboxd.`,
  };
}

export default async function ProfilePage({
  params,
}: PageProps<"/u/[username]">) {
  const { username } = await params;
  const { user, profile } = await getProfilePage(username);
  if (!profile) notFound();
  // One address per member, in the case they chose.
  if (profile.username !== username) redirect(`/u/${profile.username}`);
  const db = await getDb();
  const [distros, reviews, lists] = await Promise.all([
    loggedDistros(db, profile.id),
    listReviews(db, { authorId: profile.id, viewerId: user?.id, limit: 5 }),
    listLists(db, { ownerId: profile.id, limit: 6 }),
  ]);
  const own = profile.isViewer;

  return (
    <SiteShell user={user}>
      <ProfileHeader profile={profile} canFollow={Boolean(user)} />
      <div className="grid gap-14 pb-10">
        {profile.dailyDriver && (
          <section
            aria-labelledby="daily-driver"
            className="panel flex items-center gap-5 p-5 sm:max-w-md"
          >
            <Link
              href={`/distros/${profile.dailyDriver.slug}`}
              className="relative block aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-lg border border-white/15"
              aria-hidden="true"
              tabIndex={-1}
            >
              <DistroCover
                slug={profile.dailyDriver.slug}
                logo={profile.dailyDriver.logo}
              />
            </Link>
            <div>
              <h2
                id="daily-driver"
                className="text-sm font-semibold tracking-wide text-mist uppercase"
              >
                Daily driver
              </h2>
              <p className="text-2xl font-bold tracking-tight">
                <Link
                  href={`/distros/${profile.dailyDriver.slug}`}
                  className="hover:text-lavender"
                >
                  {profile.dailyDriver.name}
                </Link>
              </p>
            </div>
          </section>
        )}
        <section aria-labelledby="logged">
          <h2 id="logged" className="section-title">
            Logged distros
          </h2>
          {distros.length === 0 ? (
            <EmptyState>
              {own ? (
                <>
                  <strong>Nothing logged yet</strong>
                  <Link href="/log">Log a distro</Link> to start your diary.
                </>
              ) : (
                <>{profile.username} hasn’t logged a distro yet.</>
              )}
            </EmptyState>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(9rem,28%),1fr))] gap-[clamp(0.75rem,1.35vw,1.25rem)]">
              {distros.map((distro) => (
                <li key={distro.slug}>
                  <Link
                    href={`/distros/${distro.slug}`}
                    className="relative block aspect-[4/5] overflow-hidden rounded-[0.875rem] border border-white/15 hover:border-white/60"
                  >
                    <DistroCover slug={distro.slug} logo={distro.logo} />
                    {distro.current && (
                      <span className="absolute top-2 left-2 rounded-full bg-lavender px-2 py-0.5 text-xs font-bold text-[#170e2e]">
                        Using now
                      </span>
                    )}
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070816ed] to-transparent px-2 pt-12 pb-3 text-center text-sm font-bold tracking-tight">
                      {distro.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {own && distros.length > 0 && (
            <p className="mt-4">
              <Link href="/diary" className="text-link">
                Open your diary
              </Link>
            </p>
          )}
        </section>
        <section aria-labelledby="reviews">
          <h2 id="reviews" className="section-title">
            Recent reviews
          </h2>
          <ReviewList
            reviews={reviews}
            viewerId={user?.id}
            empty={
              own ? (
                <>You haven’t rated a distro yet.</>
              ) : (
                <>{profile.username} hasn’t rated a distro yet.</>
              )
            }
          />
        </section>
        <section aria-labelledby="lists">
          <h2 id="lists" className="section-title">
            Lists
          </h2>
          <ListGrid
            lists={lists}
            empty={
              own ? (
                <>
                  You have no lists. <Link href="/lists/new">Make one</Link>.
                </>
              ) : (
                <>{profile.username} hasn’t made a list yet.</>
              )
            }
          />
        </section>
      </div>
    </SiteShell>
  );
}
