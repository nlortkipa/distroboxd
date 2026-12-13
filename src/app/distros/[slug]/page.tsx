import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { cache } from "react";

import { DistroDetails } from "@/components/distro-details";
import { SiteShell } from "@/components/site-shell";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { findDistro } from "@/lib/distros";

// The metadata and the page share one query per request.
const getDistro = cache(async (slug: string) => {
  // The catalog isn't cached, so it's read at request time.
  await io();
  return findDistro(await getDb(), slug);
});

export async function generateMetadata({
  params,
}: PageProps<"/distros/[slug]">): Promise<Metadata> {
  const distro = await getDistro((await params).slug);
  if (!distro) return {};
  return { title: distro.name, description: distro.description };
}

export default async function DistroPage({
  params,
}: PageProps<"/distros/[slug]">) {
  const { slug } = await params;
  const [user, distro] = await Promise.all([getCurrentUser(), getDistro(slug)]);
  if (!distro) notFound();
  return (
    <SiteShell user={user}>
      <DistroDetails distro={distro} />
    </SiteShell>
  );
}
