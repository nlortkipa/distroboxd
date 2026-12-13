import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { cache } from "react";

import { DistroDetails } from "@/components/distro-details";
import { SiteShell } from "@/components/site-shell";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { findDistro } from "@/lib/distros";
import { listsForDistro } from "@/lib/lists";
import { findOwnReview, listReviews, ratingStats } from "@/lib/reviews";
import { wantsToTry } from "@/lib/want-to-try";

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
  const db = await getDb();
  const [stats, reviews, viewer] = await Promise.all([
    ratingStats(db, distro.id),
    listReviews(db, { distroId: distro.id, viewerId: user?.id, limit: 50 }),
    user
      ? Promise.all([
          findOwnReview(db, user.id, distro.id),
          wantsToTry(db, user.id, distro.id),
          listsForDistro(db, user.id, distro.id),
        ]).then(([review, wanted, lists]) => ({
          id: user.id,
          review,
          wanted,
          lists,
        }))
      : null,
  ]);
  return (
    <SiteShell user={user}>
      <DistroDetails
        distro={distro}
        stats={stats}
        reviews={reviews}
        viewer={viewer}
      />
    </SiteShell>
  );
}
