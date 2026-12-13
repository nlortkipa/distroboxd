import Link from "next/link";

import { DistroGrid } from "@/components/distro-grid";
import { EmptyState } from "@/components/review-card";
import { getDb } from "@/lib/db";
import { listWantToTry } from "@/lib/want-to-try";
import { MemberPage } from "../member-page";

export const metadata = { title: "Want to try", robots: { index: false } };

export default function WantToTryPage() {
  return (
    <MemberPage title={metadata.title}>
      {async (user) => {
        const distros = await listWantToTry(await getDb(), user.id);
        if (distros.length === 0) {
          return (
            <EmptyState>
              <strong>Nothing here yet</strong>
              Find a distro in the <Link href="/distros">catalog</Link> and
              choose “Want to try”. Logging a distro takes it off this list.
            </EmptyState>
          );
        }
        return (
          <>
            <p className="mb-6 text-mist">
              {distros.length} distro{distros.length === 1 ? "" : "s"} to try.
              Logging one takes it off this list.
            </p>
            <DistroGrid distros={distros} />
          </>
        );
      }}
    </MemberPage>
  );
}
