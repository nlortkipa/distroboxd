import { DistroSkeleton } from "@/components/member-skeletons";
import { MemberPage } from "../member-page";

export const metadata = { title: "Distros", robots: { index: false } };

export default function DistrosPage() {
  return (
    <MemberPage title={metadata.title}>
      <DistroSkeleton rows={2} />
    </MemberPage>
  );
}
