"use server";

import { revalidatePath } from "next/cache";
import { getAdmin, NOT_AUTHORISED } from "@/lib/auth/require-admin";
import { siteSettingsSchema, type SiteSettings } from "@/lib/site-settings";
import { toFieldErrors, type ActionResult } from "@/lib/admin/schemas";

export async function saveSiteSettings(input: SiteSettings): Promise<ActionResult<{ savedAt: string }>> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const parsed = siteSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Some fields need attention.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const savedAt = new Date().toISOString();
  const rows = Object.entries(parsed.data).map(([key, value]) => ({ key, value, updated_at: savedAt }));

  const { error } = await admin.supabase.from("site_settings").upsert(rows, { onConflict: "key" });
  if (error) {
    console.error("Error saving site settings:", error);
    return { ok: false, error: error.message };
  }

  // Contact details and stats appear in the footer, so refresh every public page.
  revalidatePath("/", "layout");
  return { ok: true, data: { savedAt } };
}
