import { FieldsSkeleton } from "@/components/member-skeletons";
import { MemberPage } from "../member-page";

export const metadata = { title: "Log a distro", robots: { index: false } };

export default function LogPage() {
  return (
    <MemberPage title={metadata.title} className="max-w-xl">
      <FieldsSkeleton
        labels={["Distro", "Dates used", "Setup", "Rating and review"]}
      />
    </MemberPage>
  );
}
