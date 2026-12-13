import { DistroSkeleton } from "@/components/member-skeletons";
import { MemberPage } from "../member-page";

export const metadata = { title: "Want to try", robots: { index: false } };

export default function WantToTryPage() {
  return (
    <MemberPage title={metadata.title}>
      <DistroSkeleton />
    </MemberPage>
  );
}
