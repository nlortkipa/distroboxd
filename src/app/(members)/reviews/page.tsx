import Link from "next/link";

import { ReviewList } from "@/components/review-card";
import { Tabs } from "@/components/tabs";
import { getDb } from "@/lib/db";
import { listReviews } from "@/lib/reviews";
import { MemberPage } from "../member-page";

export const metadata = { title: "Reviews", robots: { index: false } };

export default function ReviewsPage({ searchParams }: PageProps<"/reviews">) {
  return (
    <MemberPage title={metadata.title} className="max-w-3xl">
      {async (user) => {
        const { feed } = await searchParams;
        const tab =
          feed === "following" ? "following" : feed === "mine" ? "mine" : "all";
        const reviews = await listReviews(await getDb(), {
          viewerId: user.id,
          following: tab === "following" ? user.id : undefined,
          authorId: tab === "mine" ? user.id : undefined,
          withBody: tab === "all",
          limit: 50,
        });
        return (
          <>
            <Tabs
              label="Reviews"
              current={tab}
              tabs={[
                { id: "all", label: "Everyone", href: "/reviews" },
                {
                  id: "following",
                  label: "Following",
                  href: "/reviews?feed=following",
                },
                { id: "mine", label: "Yours", href: "/reviews?feed=mine" },
              ]}
            />
            <ReviewList
              reviews={reviews}
              viewerId={user.id}
              empty={
                tab === "following" ? (
                  <>
                    <strong>No reviews from people you follow</strong>
                    <Link href="/activity">Find people to follow</Link> to see
                    their reviews here.
                  </>
                ) : tab === "mine" ? (
                  <>
                    <strong>You haven’t rated anything yet</strong>
                    Open a distro from the <Link href="/distros">
                      catalog
                    </Link>{" "}
                    to rate and review it.
                  </>
                ) : (
                  <>
                    <strong>No reviews yet</strong>
                    Be the first: pick a distro from the{" "}
                    <Link href="/distros">catalog</Link> and review it.
                  </>
                )
              }
            />
          </>
        );
      }}
    </MemberPage>
  );
}
