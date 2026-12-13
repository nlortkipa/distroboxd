import {
  AvatarSettings,
  DeleteAccount,
  EmailSettings,
  PasswordSettings,
  ProfileSettings,
} from "@/components/settings-forms";
import { getDb } from "@/lib/db";
import { listDistros } from "@/lib/distros";
import { findSettings } from "@/lib/profiles";
import { MemberPage } from "../member-page";

export const metadata = { title: "Settings", robots: { index: false } };

export default function SettingsPage() {
  return (
    <MemberPage title={metadata.title} className="max-w-xl">
      {async (user) => {
        const db = await getDb();
        const [settings, distros] = await Promise.all([
          findSettings(db, user.id),
          listDistros(db),
        ]);
        if (!settings) return null;
        return (
          <div className="pb-6">
            <ProfileSettings
              initial={settings}
              distros={distros.map(({ slug, name }) => ({ slug, name }))}
            />
            <AvatarSettings
              username={settings.username}
              avatar={settings.avatar}
            />
            <EmailSettings
              email={settings.email}
              pendingEmail={settings.pendingEmail}
            />
            <PasswordSettings />
            <DeleteAccount />
          </div>
        );
      }}
    </MemberPage>
  );
}
