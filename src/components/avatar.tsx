import type { Person } from "@/lib/people";

const sizes = {
  sm: "size-8 text-sm",
  md: "size-10 text-base",
  lg: "size-14 text-xl",
  xl: "size-24 text-4xl sm:size-28",
};

/** A member's picture, or their initial on a colored disc. Decorative: name them nearby. */
export function Avatar({
  person,
  size = "md",
}: {
  person: Pick<Person, "username" | "avatar">;
  size?: keyof typeof sizes;
}) {
  const className = `${sizes[size]} shrink-0 rounded-full border border-[#685197] object-cover`;
  if (person.avatar) {
    return (
      // Avatars are tiny, already-resized images served by our own API.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={person.avatar}
        alt=""
        className={className}
        loading="lazy"
        decoding="async"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${className} grid place-items-center bg-[#382b55] font-bold text-[#dfd2ff]`}
    >
      {person.username[0]?.toUpperCase()}
    </span>
  );
}
