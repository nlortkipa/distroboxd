import { io } from "next/cache";
import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { findProfile } from "@/lib/profiles";

/** The viewer and the profile at /u/<username>, shared by metadata and page. */
export const getProfilePage = cache(async (username: string) => {
  const user = await getCurrentUser();
  await io();
  const profile = await findProfile(await getDb(), username, user?.id);
  return { user, profile };
});
