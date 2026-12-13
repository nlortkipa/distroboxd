import { ActivitySkeleton } from "@/components/member-skeletons";
import { MemberPage } from "../member-page";

export const metadata = { title: "Activity", robots: { index: false } };

export default function ActivityPage() {
  return (
    <MemberPage title={metadata.title} className="max-w-2xl">
      <ActivitySkeleton count={8} />
    </MemberPage>
  );
}
