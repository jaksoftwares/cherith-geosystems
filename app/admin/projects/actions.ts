"use server";

import { revalidatePath } from "next/cache";
import { getAdmin, NOT_AUTHORISED } from "@/lib/auth/require-admin";
import { projectSchema, toFieldErrors, type ActionResult, type ProjectInput } from "@/lib/admin/schemas";

export async function saveProject(id: string | null, input: ProjectInput): Promise<ActionResult<{ slug: string }>> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Some fields need attention.", fieldErrors: toFieldErrors(parsed.error) };
  }
  const values = parsed.data;

  const { data: clash } = await admin.supabase.from("projects").select("id").eq("slug", values.slug).maybeSingle();
  if (clash && clash.id !== id) {
    return { ok: false, error: "Another project already uses this URL slug.", fieldErrors: { slug: "Already in use" } };
  }

  let previousSlug: string | null = null;
  if (id) {
    const { data: existing } = await admin.supabase.from("projects").select("slug").eq("id", id).single();
    previousSlug = existing?.slug ?? null;
    const { error } = await admin.supabase.from("projects").update(values).eq("id", id);
    if (error) {
      console.error("Error updating project:", error);
      return { ok: false, error: error.message };
    }
  } else {
    const { error } = await admin.supabase.from("projects").insert([values]);
    if (error) {
      console.error("Error creating project:", error);
      return { ok: false, error: error.message };
    }
  }

  revalidatePath("/admin/projects");
  revalidatePath("/projects");
  revalidatePath(`/projects/${values.slug}`);
  revalidatePath("/");
  if (previousSlug && previousSlug !== values.slug) revalidatePath(`/projects/${previousSlug}`);

  return { ok: true, data: { slug: values.slug } };
}

export async function deleteProject(id: string): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const { error } = await admin.supabase.from("projects").delete().eq("id", id);
  if (error) {
    console.error("Error deleting project:", error);
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/projects");
  revalidatePath("/projects");
  revalidatePath("/");
  return { ok: true, data: undefined };
}
