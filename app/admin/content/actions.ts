"use server";

import { revalidatePath } from "next/cache";
import { getAdmin, NOT_AUTHORISED } from "@/lib/auth/require-admin";
import { RESOURCES, RESOURCE_KEYS, type ResourceKey } from "@/lib/admin/content-resources";
import { toFieldErrors, type ActionResult } from "@/lib/admin/schemas";

const ADMIN_PATHS: Record<ResourceKey, string> = {
  leadership: "/admin/partners",
  partners: "/admin/partners",
  testimonials: "/admin/testimonials",
  regional: "/admin/regional",
  assets: "/admin/assets",
};

function refresh(resource: ResourceKey) {
  revalidatePath(ADMIN_PATHS[resource]);
  for (const path of RESOURCES[resource].revalidate) revalidatePath(path);
}

function isResource(key: string): key is ResourceKey {
  return (RESOURCE_KEYS as readonly string[]).includes(key);
}

export async function saveContentItem(
  resource: ResourceKey,
  id: string | null,
  input: Record<string, unknown>
): Promise<ActionResult> {
  if (!isResource(resource)) return { ok: false, error: "Unknown content type." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const def = RESOURCES[resource];
  const parsed = def.schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Some fields need attention.", fieldErrors: toFieldErrors(parsed.error) };
  }
  const values = parsed.data;

  if (id) {
    const { error } = await admin.supabase.from(def.table).update(values).eq("id", id);
    if (error) return { ok: false, error: error.message };
  } else {
    const row: Record<string, unknown> = { ...values };
    if (def.orderable) {
      // New items go to the end of the list.
      const { data: last } = await admin.supabase
        .from(def.table)
        .select("position")
        .order("position", { ascending: false })
        .limit(1)
        .maybeSingle();
      row.position = (last?.position ?? -1) + 1;
    }
    const { error } = await admin.supabase.from(def.table).insert([row]);
    if (error) return { ok: false, error: error.message };
  }

  refresh(resource);
  return { ok: true, data: undefined };
}

export async function deleteContentItem(resource: ResourceKey, id: string): Promise<ActionResult> {
  if (!isResource(resource)) return { ok: false, error: "Unknown content type." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const { error } = await admin.supabase.from(RESOURCES[resource].table).delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  refresh(resource);
  return { ok: true, data: undefined };
}

/** Moves an item one place up or down and renumbers the list 0..n. */
export async function moveContentItem(resource: ResourceKey, id: string, direction: "up" | "down"): Promise<ActionResult> {
  if (!isResource(resource)) return { ok: false, error: "Unknown content type." };
  const def = RESOURCES[resource];
  if (!def.orderable) return { ok: false, error: "This list can't be reordered." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const { data: rows, error } = await admin.supabase
    .from(def.table)
    .select("id, position")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error || !rows) return { ok: false, error: error?.message ?? "Couldn't load the list." };

  const ids = rows.map((r) => r.id as string);
  const from = ids.indexOf(id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from === -1 || to < 0 || to >= ids.length) return { ok: true, data: undefined };
  [ids[from], ids[to]] = [ids[to], ids[from]];

  const results = await Promise.all(
    ids.map((rowId, index) => admin.supabase.from(def.table).update({ position: index }).eq("id", rowId))
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return { ok: false, error: failed.error.message };

  refresh(resource);
  return { ok: true, data: undefined };
}
