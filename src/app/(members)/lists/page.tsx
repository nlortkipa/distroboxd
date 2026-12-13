import { ListsSkeleton } from "@/components/member-skeletons";
import { MemberPage } from "../member-page";

export const metadata = { title: "Lists", robots: { index: false } };

export default function ListsPage() {
  return (
    <MemberPage title={metadata.title}>
      <h2 className="mb-5 text-xl font-bold tracking-tight">My lists</h2>
      <ListsSkeleton />
      <h2 className="mt-12 mb-5 text-xl font-bold tracking-tight">
        Popular lists
      </h2>
      <ListsSkeleton />
    </MemberPage>
  );
}
