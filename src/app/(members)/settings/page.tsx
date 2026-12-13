import { FieldsSkeleton } from "@/components/member-skeletons";
import { MemberPage } from "../member-page";

export const metadata = { title: "Settings", robots: { index: false } };

export default function SettingsPage() {
  return (
    <MemberPage title={metadata.title} className="max-w-xl">
      <FieldsSkeleton labels={["Avatar", "Username", "Email", "Password"]} />
    </MemberPage>
  );
}
