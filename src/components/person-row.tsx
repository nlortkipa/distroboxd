import Link from "next/link";

import type { Person } from "@/lib/people";
import { Avatar } from "./avatar";
import { EmptyState } from "./review-card";
import { FollowButton } from "./follow-button";

export type PersonEntry = Person & {
  bio: string;
  following: boolean;
  isViewer?: boolean;
};

/** Members with a follow button each. `canFollow` is false for visitors. */
export function PeopleList({
  people,
  canFollow,
  empty,
}: {
  people: PersonEntry[];
  canFollow: boolean;
  empty: React.ReactNode;
}) {
  if (people.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <ul className="divide-y divide-white/10">
      {people.map((person) => (
        <li key={person.username} className="flex items-center gap-4 py-3.5">
          <Link
            href={`/u/${person.username}`}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <Avatar person={person} />
            <span className="min-w-0">
              <span className="block truncate font-semibold hover:text-lavender">
                {person.username}
              </span>
              {person.bio && (
                <span className="block truncate text-sm text-mist">
                  {person.bio}
                </span>
              )}
            </span>
          </Link>
          {canFollow && !person.isViewer && (
            <FollowButton
              username={person.username}
              following={person.following}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
