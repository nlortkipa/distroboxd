import Link from "next/link";
import { LuHeart, LuMessageCircle, LuUserPlus } from "react-icons/lu";

import { Avatar } from "@/components/avatar";
import { MarkNotificationsRead } from "@/components/mark-notifications-read";
import { EmptyState } from "@/components/review-card";
import { getDb } from "@/lib/db";
import { timeAgo } from "@/lib/dates";
import { listNotifications, type NotificationItem } from "@/lib/notifications";
import { MemberPage } from "../member-page";

export const metadata = { title: "Notifications", robots: { index: false } };

const icons = { follow: LuUserPlus, like: LuHeart, comment: LuMessageCircle };

function Message({ item }: { item: NotificationItem }) {
  const actor = (
    <strong className="font-semibold text-white">{item.actor.username}</strong>
  );
  switch (item.type) {
    case "follow":
      return <>{actor} started following you</>;
    case "like":
      return (
        <>
          {actor} liked your review of {item.distroName}
        </>
      );
    case "comment":
      return (
        <>
          {actor} commented on your review of {item.distroName}
          {item.comment && (
            <span className="mt-1 line-clamp-2 block text-[#dcdde9]">
              “{item.comment}”
            </span>
          )}
        </>
      );
  }
}

export default function NotificationsPage() {
  return (
    <MemberPage title={metadata.title} className="max-w-2xl">
      {async (user) => {
        const items = await listNotifications(await getDb(), user.id);
        const now = new Date();
        if (items.length === 0) {
          return (
            <EmptyState>
              <strong>No notifications yet</strong>
              You’ll hear about it here when someone follows you, or likes or
              comments on your reviews.
            </EmptyState>
          );
        }
        return (
          <>
            {user.unread > 0 && <MarkNotificationsRead />}
            <ul className="divide-y divide-white/10">
              {items.map((item) => {
                const Icon = icons[item.type];
                const href = item.reviewId
                  ? `/reviews/${item.reviewId}${item.type === "comment" ? "#comments" : ""}`
                  : `/u/${item.actor.username}`;
                return (
                  <li key={item.id}>
                    <Link
                      href={href}
                      className="-mx-3 grid grid-cols-[2.5rem_1fr_auto] items-start gap-4 rounded-xl px-3 py-3.5 hover:bg-white/5"
                    >
                      <span className="relative">
                        <Avatar person={item.actor} />
                        <Icon
                          aria-hidden="true"
                          className="absolute -right-1 -bottom-1 rounded-full bg-ink p-0.5 text-lg text-lavender"
                        />
                      </span>
                      <span className="min-w-0 text-mist">
                        <Message item={item} />
                        <time
                          dateTime={item.createdAt.toISOString()}
                          className="block text-sm"
                        >
                          {timeAgo(item.createdAt, now)}
                        </time>
                      </span>
                      {!item.readAt && (
                        <span className="mt-2 size-2.5 rounded-full bg-lavender">
                          <span className="sr-only">Unread</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        );
      }}
    </MemberPage>
  );
}
