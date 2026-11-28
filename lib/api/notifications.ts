"use server";

import { getAdmin } from "@/lib/auth/require-admin";
import { LEAD_SOURCES } from "@/lib/admin/leads";

const TITLES: Record<string, string> = {
  "General Inquiry": "New inquiry",
  "Survey Request": "New survey request",
  "Quote Request": "New quote request",
  Consultation: "New consultation request",
};

export type NotificationType = "General Inquiry" | "Survey Request" | "Quote Request" | "Consultation";

export interface Notification {
  id: string;
  title: string;
  type: NotificationType;
  created_at: string;
}

export async function getUnreadNotifications(): Promise<Notification[]> {
  const admin = await getAdmin();
  if (!admin) return [];
  const { supabase } = admin;

  const lists = await Promise.all(
    LEAD_SOURCES.map(async (source) => {
      const base = () => supabase.from(source.table).select("id, name, created_at").order("created_at", { ascending: false }).limit(10);
      // Unread = read_at is null; before that column exists, fall back to status = 'New'.
      const primary = await base().is("read_at", null);
      const { data } = primary.error ? await base().eq("status", "New") : primary;
      return (data ?? []).map((l) => ({
        id: l.id as string,
        title: `${TITLES[source.type]} from ${l.name}`,
        type: source.type as NotificationType,
        created_at: l.created_at as string,
      }));
    })
  );

  return lists
    .flat()
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 10);
}
