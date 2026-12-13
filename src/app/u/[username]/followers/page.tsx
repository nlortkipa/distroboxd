import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PeopleList } from "@/components/person-row";
import { ProfileHeader } from "@/components/profile-header";
import { Tabs } from "@/components/tabs";
import { SiteShell } from "@/components/site-shell";
import { getDb } from "@/lib/db";
import { listConnections } from "@/lib/follows";
import { getProfilePage } from "../profile-data";

export async function generateMetadata({
  params,
}: PageProps<"/u/[username]/followers">): Promise<Metadata> {
  const { profile } = await getProfilePage((await params).username);
  return profile ? { title: `Followers · ${profile.username}` } : {};
}

export default async function FollowersPage({
  params,
}: PageProps<"/u/[username]/followers">) {
  const { user, profile } = await getProfilePage((await params).username);
  if (!profile) notFound();
  const people = await listConnections(
    await getDb(),
    profile.id,
    "followers",
    user?.id,
  );
  const base = `/u/${profile.username}`;
  return (
    <SiteShell user={user}>
      <ProfileHeader profile={profile} canFollow={Boolean(user)} />
      <div className="max-w-2xl pb-10">
        <Tabs
          label="Connections"
          current="followers"
          tabs={[
            { id: "followers", label: "Followers", href: `${base}/followers` },
            { id: "following", label: "Following", href: `${base}/following` },
          ]}
        />
        <PeopleList
          people={people.map((person) => ({
            ...person,
            following: person.followedByViewer,
          }))}
          canFollow={Boolean(user)}
          empty={<>No followers yet.</>}
        />
      </div>
    </SiteShell>
  );
}
