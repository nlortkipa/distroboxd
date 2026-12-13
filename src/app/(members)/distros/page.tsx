import { DistroCatalog } from "@/components/distro-grid";
import { readDistroFilters } from "@/lib/distros";
import { MemberPage } from "../member-page";

export const metadata = { title: "Distros", robots: { index: false } };

export default function DistrosPage({ searchParams }: PageProps<"/distros">) {
  return (
    <MemberPage title={metadata.title}>
      {async () => (
        <DistroCatalog filters={readDistroFilters(await searchParams)} />
      )}
    </MemberPage>
  );
}
