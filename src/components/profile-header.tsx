import Link from "next/link";
import { LuSettings } from "react-icons/lu";

import { formatMonth } from "@/lib/dates";
import type { Profile } from "@/lib/profiles";
import { Avatar } from "./avatar";
import { FollowButton } from "./follow-button";

/** The top of a profile: picture, name, bio, stats and the follow button. */
export function ProfileHeader({
  profile,
  canFollow,
}: {
  profile: Profile;
  canFollow: boolean;
}) {
  const base = `/u/${profile.username}`;
  const stats = [
    { label: "Distros", value: profile.stats.distros, href: base },
    { label: "Reviews", value: profile.stats.reviews, href: `${base}#reviews` },
    { label: "Lists", value: profile.stats.lists, href: `${base}#lists` },
    {
      label: "Followers",
      value: profile.stats.followers,
      href: `${base}/followers`,
    },
    {
      label: "Following",
      value: profile.stats.following,
      href: `${base}/following`,
    },
  ];
  return (
    <header className="flex flex-wrap items-center gap-x-8 gap-y-6 pt-10 pb-10 sm:pt-14">
      <div className="flex min-w-0 flex-1 items-center gap-5">
        <Avatar person={profile} size="xl" />
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-[-0.045em] [overflow-wrap:anywhere] sm:text-[2.5rem]">
            <Link href={base}>{profile.username}</Link>
          </h1>
          {profile.bio && (
            <p className="mt-1 max-w-xl whitespace-pre-line text-[#dcdde9]">
              {profile.bio}
            </p>
          )}
          <p className="mt-1 text-sm text-mist">
            Joined {formatMonth(profile.joinedAt)}
          </p>
          <div className="mt-3">
            {profile.isViewer ? (
              <Link href="/settings" className="secondary-action">
                <LuSettings aria-hidden="true" /> Edit profile
              </Link>
            ) : (
              canFollow && (
                <FollowButton
                  username={profile.username}
                  following={profile.followedByViewer}
                />
              )
            )}
          </div>
        </div>
      </div>
      <dl className="flex flex-wrap gap-x-7 gap-y-3">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col-reverse">
            <dt className="text-sm text-mist">{stat.label}</dt>
            <dd className="text-2xl font-bold tracking-tight">
              <Link
                href={stat.href}
                aria-label={`${stat.value} ${stat.label.toLowerCase()}`}
                className="hover:text-lavender"
              >
                {stat.value}
              </Link>
            </dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
