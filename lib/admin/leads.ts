import type { AdminContext } from "@/lib/auth/require-admin";
import type { NormalizedMessage } from "@/app/admin/inbox/types";
import type { MessageType } from "@/app/admin/inbox/actions";

type Supabase = AdminContext["supabase"];

/** The four website forms and the table each one writes to. `key` is used in URLs. */
export const LEAD_SOURCES = [
  { key: "inquiry", table: "contacts", type: "General Inquiry" },
  { key: "survey", table: "survey_requests", type: "Survey Request" },
  { key: "quote", table: "quote_requests", type: "Quote Request" },
  { key: "consultation", table: "consultations", type: "Consultation" },
] as const satisfies readonly { key: string; table: string; type: MessageType }[];

export type LeadSource = (typeof LEAD_SOURCES)[number];

export function tableForType(type: MessageType): string {
  return LEAD_SOURCES.find((s) => s.type === type)!.table;
}

/**
 * Counts unread leads in one table. "Unread" means read_at is null (added in
 * migration 20261129000003). If that column doesn't exist yet, falls back to
 * the old rule, status = 'New', so counts keep working before the migration runs.
 */
export async function countUnread(supabase: Supabase, table: string): Promise<number> {
  const { count, error } = await supabase.from(table).select("id", { count: "exact", head: true }).is("read_at", null);
  if (!error) return count ?? 0;
  const fallback = await supabase.from(table).select("id", { count: "exact", head: true }).eq("status", "New");
  return fallback.count ?? 0;
}

export async function countAllUnread(supabase: Supabase): Promise<number> {
  const counts = await Promise.all(LEAD_SOURCES.map((s) => countUnread(supabase, s.table)));
  return counts.reduce((a, b) => a + b, 0);
}

/** Maps a row from any of the four lead tables to the inbox's common shape. */
export function normalizeLead(source: LeadSource, row: Record<string, unknown>): NormalizedMessage {
  const str = (k: string) => (typeof row[k] === "string" ? (row[k] as string) : undefined);
  const base = {
    id: row.id as string,
    name: str("name") ?? "Unknown",
    email: str("email") ?? "",
    phone: str("phone") ?? null,
    status: str("status") ?? "New",
    created_at: row.created_at as string,
    // Before the read_at migration runs, treat anything still "New" as unread.
    read_at: "read_at" in row ? ((row.read_at as string | null) ?? null) : row.status === "New" ? null : (row.created_at as string),
    type: source.type,
  };
  switch (source.type) {
    case "General Inquiry":
      return { ...base, message: str("message") };
    case "Survey Request":
      return { ...base, location: str("location"), survey_type: str("survey_type"), details: str("details") };
    case "Quote Request":
      return { ...base, service: str("service"), details: str("details") };
    case "Consultation":
      return { ...base, topic: str("topic"), description: str("description") };
  }
}
