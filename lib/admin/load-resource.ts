import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth/require-admin";
import { RESOURCES, type ResourceKey } from "@/lib/admin/content-resources";

/** Loads all rows of a list resource for an admin page, in display order. */
export async function loadResourceRows(resource: ResourceKey) {
  const admin = await getAdmin();
  if (!admin) redirect("/auth/login");

  const def = RESOURCES[resource];
  let query = admin.supabase.from(def.table).select("*");
  query = def.orderable
    ? query.order("position", { ascending: true }).order("created_at", { ascending: true })
    : query.order("created_at", { ascending: false });

  const { data, error } = await query;
  return { rows: (data ?? []) as (Record<string, unknown> & { id: string })[], error: error?.message ?? null };
}
