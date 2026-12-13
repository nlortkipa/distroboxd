import { DistroCatalog } from "@/components/distro-grid";
import { MemberPage } from "../member-page";

export const metadata = { title: "Distros", robots: { index: false } };

export default function DistrosPage() {
  return (
    <MemberPage title={metadata.title} comingSoon={false}>
      <DistroCatalog />
    </MemberPage>
  );
}
