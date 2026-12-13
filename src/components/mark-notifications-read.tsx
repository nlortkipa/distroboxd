"use client";

import { useEffect } from "react";

import { postJson } from "@/lib/post-json";

/**
 * Marks notifications read once the page has shown them. The page isn't
 * refreshed, so the unread dots stay for this visit and the header's count
 * clears on the next page.
 */
export function MarkNotificationsRead() {
  useEffect(() => {
    void postJson("/api/notifications/read", {});
  }, []);
  return null;
}
