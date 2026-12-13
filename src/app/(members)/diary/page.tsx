import { DiarySkeleton } from "@/components/member-skeletons";
import { MemberPage } from "../member-page";

export const metadata = { title: "My diary", robots: { index: false } };

export default function DiaryPage() {
  return (
    <MemberPage title={metadata.title} className="max-w-3xl">
      <DiarySkeleton />
    </MemberPage>
  );
}
