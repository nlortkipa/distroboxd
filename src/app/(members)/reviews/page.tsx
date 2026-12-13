import { ReviewsSkeleton } from "@/components/member-skeletons";
import { MemberPage } from "../member-page";

export const metadata = { title: "Reviews", robots: { index: false } };

export default function ReviewsPage() {
  return (
    <MemberPage title={metadata.title} className="max-w-3xl">
      <ReviewsSkeleton count={5} />
    </MemberPage>
  );
}
