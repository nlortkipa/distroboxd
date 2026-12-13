import { redirect } from "next/navigation";

import { MemberPage } from "../member-page";

export const metadata = { title: "My profile", robots: { index: false } };

/** Profiles live at /u/<username>; this is a shortcut to your own. */
export default function ProfilePage() {
  return (
    <MemberPage title={metadata.title}>
      {(user) => redirect(`/u/${user.username}`)}
    </MemberPage>
  );
}
