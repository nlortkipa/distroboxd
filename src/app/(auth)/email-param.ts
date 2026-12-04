import { validateEmail } from "@/lib/auth/validation";

/** The ?email= a code page was opened with, if it looks like an email. */
export async function emailParam(searchParams: Promise<Record<string, string | string[] | undefined>>) {
  const { email } = await searchParams;
  if (typeof email !== "string") return undefined;
  const value = email.trim().toLowerCase();
  return validateEmail(value) ? undefined : value;
}
