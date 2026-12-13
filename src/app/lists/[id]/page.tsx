import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { Avatar } from "@/components/avatar";
import { DistroCover } from "@/components/distro-cover";
import { ListEditor, RemoveFromList } from "@/components/list-editor";
import { EmptyState } from "@/components/review-card";
import { SiteShell } from "@/components/site-shell";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { formatDay } from "@/lib/dates";
import { listDistros } from "@/lib/distros";
import { findList } from "@/lib/lists";
import { isUuid } from "@/lib/problem";

const getList = cache(async (id: string) => {
  await io();
  return isUuid(id) ? findList(await getDb(), id) : undefined;
});

export async function generateMetadata({
  params,
}: PageProps<"/lists/[id]">): Promise<Metadata> {
  const list = await getList((await params).id);
  if (!list) return {};
  return {
    title: `${list.name} by ${list.owner.username}`,
    description:
      list.description ||
      `A list of ${list.items} Linux distros on distroboxd.`,
  };
}

export default async function ListPage({ params }: PageProps<"/lists/[id]">) {
  const { id } = await params;
  const [user, list] = await Promise.all([getCurrentUser(), getList(id)]);
  if (!list) notFound();
  const owner = user?.id === list.ownerId;
  const onList = new Set(list.distros.map((distro) => distro.slug));
  const available = owner
    ? (await listDistros(await getDb()))
        .filter((distro) => !onList.has(distro.slug))
        .map(({ slug, name }) => ({ slug, name }))
    : [];

  return (
    <SiteShell user={user}>
      <article className="mx-auto max-w-5xl pb-10">
        <header className="pt-10 pb-8 sm:pt-14">
          <p className="mb-3 flex items-center gap-2 text-sm text-mist">
            <Link
              href={`/u/${list.owner.username}`}
              className="inline-flex items-center gap-2 font-semibold text-white hover:text-lavender"
            >
              <Avatar person={list.owner} size="sm" />
              {list.owner.username}
            </Link>
            <span aria-hidden="true">·</span>
            <span>
              Updated {formatDay(list.updatedAt.toISOString().slice(0, 10))}
            </span>
          </p>
          <h1 className="text-3xl font-bold tracking-[-0.045em] [overflow-wrap:anywhere] sm:text-[2.5rem]">
            {list.name}
          </h1>
          {list.description && (
            <p className="mt-3 max-w-2xl leading-relaxed whitespace-pre-line text-[#dcdde9]">
              {list.description}
            </p>
          )}
          <p className="mt-3 text-sm text-mist">
            {list.items} distro{list.items === 1 ? "" : "s"}
          </p>
        </header>
        {owner && <ListEditor list={list} available={available} />}
        {list.distros.length === 0 ? (
          <EmptyState>
            <strong>This list is empty</strong>
            {owner
              ? "Add a distro above, or from any distro’s page."
              : "Check back later."}
          </EmptyState>
        ) : (
          <ol className="grid grid-cols-[repeat(auto-fill,minmax(min(10.5rem,28%),1fr))] gap-[clamp(0.75rem,1.35vw,1.25rem)]">
            {list.distros.map((distro) => (
              <li key={distro.slug} className="relative">
                {owner && (
                  <RemoveFromList
                    listId={list.id}
                    distro={distro.slug}
                    name={distro.name}
                  />
                )}
                <Link
                  href={`/distros/${distro.slug}`}
                  className="relative block aspect-[4/5] overflow-hidden rounded-[0.875rem] border border-white/15 hover:border-white/60"
                >
                  <DistroCover slug={distro.slug} logo={distro.logo} />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070816ed] to-transparent px-2 pt-14 pb-4 text-center font-bold tracking-tight">
                    {distro.name}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </article>
    </SiteShell>
  );
}
