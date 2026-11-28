"use server";

import { revalidatePath } from "next/cache";
import { getAdmin, NOT_AUTHORISED } from "@/lib/auth/require-admin";
import { serviceSchema, toFieldErrors, type ActionResult, type ServiceInput } from "@/lib/admin/schemas";

export async function saveService(id: string | null, input: ServiceInput): Promise<ActionResult<{ slug: string }>> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const parsed = serviceSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Some fields need attention.", fieldErrors: toFieldErrors(parsed.error) };
  }
  const values = parsed.data;

  // Slugs must be unique; check first so the admin gets a clear message.
  const { data: clash } = await admin.supabase.from("services").select("id").eq("slug", values.slug).maybeSingle();
  if (clash && clash.id !== id) {
    return { ok: false, error: "Another service already uses this URL slug.", fieldErrors: { slug: "Already in use" } };
  }

  let previousSlug: string | null = null;
  if (id) {
    const { data: existing } = await admin.supabase.from("services").select("slug").eq("id", id).single();
    previousSlug = existing?.slug ?? null;
    const { error } = await admin.supabase.from("services").update(values).eq("id", id);
    if (error) {
      console.error("Error updating service:", error);
      return { ok: false, error: error.message };
    }
  } else {
    const { error } = await admin.supabase.from("services").insert([values]);
    if (error) {
      console.error("Error creating service:", error);
      return { ok: false, error: error.message };
    }
  }

  revalidatePath("/admin/services");
  revalidatePath("/services");
  revalidatePath(`/services/${values.slug}`);
  if (previousSlug && previousSlug !== values.slug) revalidatePath(`/services/${previousSlug}`);

  return { ok: true, data: { slug: values.slug } };
}

/** Moves a service one place up or down in display order and renumbers all services 0..n. */
export async function moveService(id: string, direction: "up" | "down"): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const { data: rows, error } = await admin.supabase
    .from("services")
    .select("id")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error || !rows) return { ok: false, error: error?.message ?? "Couldn't load services." };

  const ids = rows.map((r) => r.id as string);
  const from = ids.indexOf(id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from === -1 || to < 0 || to >= ids.length) return { ok: true, data: undefined };
  [ids[from], ids[to]] = [ids[to], ids[from]];

  const results = await Promise.all(ids.map((rowId, index) => admin.supabase.from("services").update({ position: index }).eq("id", rowId)));
  const failed = results.find((r) => r.error);
  if (failed?.error) return { ok: false, error: failed.error.message };

  revalidatePath("/admin/services");
  revalidatePath("/services");
  revalidatePath("/");
  return { ok: true, data: undefined };
}

export async function deleteService(id: string): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const { error } = await admin.supabase.from("services").delete().eq("id", id);
  if (error) {
    console.error("Error deleting service:", error);
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/services");
  revalidatePath("/services");
  return { ok: true, data: undefined };
}
