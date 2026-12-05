import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import {
  ChangeEmailFlow,
  ChangePasswordForm,
  ChangeUsernameForm,
  DeleteAccountForm,
} from "@/components/auth/forms";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buttonSecondary } from "@/components/ui";
import { signOut } from "@/lib/auth/actions";
import { authHref } from "@/lib/auth/next-path";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

// Section titles and descriptions are static, so they're in the shell; only
// the forms wait for the session.
export default function SettingsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 pt-28 pb-24 sm:px-8 sm:pt-36 sm:pb-32">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
          <div>
            <h1 className="font-display text-[2.5rem] leading-[1.06] sm:text-[3rem]">Settings</h1>
            <p className="mt-3 text-[1.0625rem] leading-relaxed text-soft">
              Your username, sign-in details and account.
            </p>
          </div>
          {/* The header drops sign out on phones, so it's always here. */}
          <form action={signOut} className="max-sm:w-full">
            <button type="submit" className={`${buttonSecondary} max-sm:w-full`}>
              Sign out
            </button>
          </form>
        </div>
        <Suspense fallback={<Sections forms={SKELETONS} />}>
          <SettingsForms />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

type Forms = Record<"username" | "email" | "password" | "delete", ReactNode>;

async function SettingsForms() {
  // getSession, not getSessionForNav: an auth failure must not look signed out.
  const session = await getSession();
  if (!session) redirect(authHref("/sign-in", { next: "/settings" }));

  const { email } = session.user;
  const username = session.user.username ?? session.user.name;

  return (
    <Sections
      forms={{
        username: <ChangeUsernameForm username={username} />,
        email: <ChangeEmailFlow email={email} />,
        password: <ChangePasswordForm username={username} />,
        delete: <DeleteAccountForm username={username} />,
      }}
    />
  );
}

function Sections({ forms }: { forms: Forms }) {
  return (
    <div className="mt-12 border-t border-line sm:mt-16">
      <Section
        id="username"
        title="Username"
        description="Your @handle on distroboxd. You can sign in with it or with your email."
      >
        {forms.username}
      </Section>
      <Section
        id="email"
        title="Email"
        description="Where we send verification codes. You can sign in with it too."
      >
        {forms.email}
      </Section>
      <Section
        id="password"
        title="Password"
        description="Use one you don't use on any other site."
      >
        {forms.password}
      </Section>
      <Section
        id="delete"
        title="Delete account"
        danger
        description="Permanently deletes your account and everything in it."
      >
        {forms.delete}
      </Section>
    </div>
  );
}

/** A settings row: title and description on the left, the form on the right. */
function Section({
  id,
  title,
  danger = false,
  description,
  children,
}: {
  id: string;
  title: string;
  danger?: boolean;
  description: ReactNode;
  children: ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="grid scroll-mt-24 gap-6 border-b border-line py-10 sm:py-12 lg:grid-cols-12 lg:gap-x-8"
    >
      <div className="lg:col-span-4">
        <h2 id={headingId} className={`text-lg font-semibold ${danger ? "text-danger" : "text-fg"}`}>
          {title}
        </h2>
        <p className="mt-1.5 max-w-[38ch] leading-relaxed text-muted">{description}</p>
      </div>
      <div className="max-w-[28rem] lg:col-span-6 lg:col-start-6">{children}</div>
    </section>
  );
}

/** Same shapes as the forms, while the session loads. */
function SkeletonField() {
  return (
    <div>
      <div className="h-5 w-28 rounded-md bg-raised" />
      <div className="mt-2 h-12 rounded-xl border border-line bg-panel" />
    </div>
  );
}

function SkeletonButton({ className = "" }: { className?: string }) {
  return <div className={`mt-1 h-12 w-full rounded-full bg-raised sm:w-40 ${className}`} />;
}

function Skeleton({ fields, button }: { fields: number; button?: string }) {
  return (
    <div aria-hidden="true" className="grid animate-pulse gap-5 motion-reduce:animate-none">
      {Array.from({ length: fields }, (_, i) => (
        <SkeletonField key={i} />
      ))}
      <SkeletonButton className={button} />
    </div>
  );
}

const SKELETONS: Forms = {
  username: <Skeleton fields={1} />,
  email: <Skeleton fields={1} button="sm:w-32" />,
  password: <Skeleton fields={2} button="sm:w-44" />,
  delete: <SkeletonButton className="sm:w-40" />,
};
