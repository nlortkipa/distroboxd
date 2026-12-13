import { ListForm } from "@/components/list-form";
import { getDb } from "@/lib/db";
import { findDistro } from "@/lib/distros";
import { MemberPage } from "../../member-page";

export const metadata = { title: "New list", robots: { index: false } };

export default function NewListPage({ searchParams }: PageProps<"/lists/new">) {
  return (
    <MemberPage title={metadata.title} className="max-w-xl">
      {async () => {
        const { distro: slug } = await searchParams;
        const distro =
          typeof slug === "string"
            ? await findDistro(await getDb(), slug)
            : undefined;
        return (
          <ListForm
            distro={distro && { slug: distro.slug, name: distro.name }}
          />
        );
      }}
    </MemberPage>
  );
}
