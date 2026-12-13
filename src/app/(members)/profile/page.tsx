import { DistroSkeleton, ReviewsSkeleton } from "@/components/member-skeletons";
import { MemberPage } from "../member-page";

export const metadata = { title: "My profile", robots: { index: false } };

export default function ProfilePage() {
  return (
    <MemberPage title={metadata.title}>
      <div aria-hidden="true" className="mb-10 flex items-center gap-5">
        <div className="size-20 rounded-full bg-white/10" />
        <div className="w-1/2">
          <div className="mb-3 h-4 max-w-36 rounded-full bg-white/15" />
          <div className="h-3 max-w-72 rounded-full bg-white/10" />
        </div>
      </div>
      <h2 className="mb-5 text-xl font-bold tracking-tight">Logged distros</h2>
      <DistroSkeleton />
      <h2 className="mt-12 mb-5 text-xl font-bold tracking-tight">
        Recent reviews
      </h2>
      <ReviewsSkeleton count={2} />
    </MemberPage>
  );
}
