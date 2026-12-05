import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DeleteAccountSetting, PasswordSetting, UsernameSetting } from "@/components/auth/forms";
import { SettingRow } from "@/components/setting-row";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buttonSecondary } from "@/components/ui";
import { signOut } from "@/lib/auth/actions";
import { authHref } from "@/lib/auth/next-path";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 pt-28 pb-24 sm:px-8 sm:pt-36 sm:pb-32">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
            <div>
              <h1 className="font-display text-[2.5rem] leading-[1.06] sm:text-[3rem]">Settings</h1>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-soft">
                Your username, password and account.
              </p>
            </div>
            {/* The header drops sign out on phones, so it's always here. */}
            <form action={signOut} className="max-sm:w-full">
              <button type="submit" className={`${buttonSecondary} max-sm:w-full`}>
                Sign out
              </button>
            </form>
          </div>
          <div className="mt-10 border-t border-line sm:mt-14">
            <Suspense fallback={<SettingsSkeleton />}>
              <Settings />
            </Suspense>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

async function Settings() {
  // getSession, not getSessionForNav: an auth failure must not look signed out.
  const session = await getSession();
  if (!session) redirect(authHref("/sign-in", { next: "/settings" }));

  const username = session.user.username ?? session.user.name;

  return (
    <>
      <UsernameSetting username={username} />
      <PasswordSetting username={username} />
      <DeleteAccountSetting username={username} />
    </>
  );
}

/** Same rows as the real ones, while the session loads. */
function SettingsSkeleton() {
  const button = <div className="h-12 w-full rounded-full bg-raised sm:w-44" />;
  return (
    <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
      <SettingRow
        id="username"
        title="Username"
        description={
          <>
            <div className="my-1 h-5 w-32 rounded-md bg-raised" />
            <p>You can sign in with it or with your email.</p>
          </>
        }
        action={button}
      />
      <SettingRow
        id="password"
        title="Password"
        description="Changing it signs you out on your other devices."
        action={button}
      />
      <SettingRow
        id="delete"
        title="Delete account"
        danger
        description="Permanently deletes your account and everything in it."
        action={button}
      />
    </div>
  );
}
