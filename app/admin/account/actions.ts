"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdmin, NOT_AUTHORISED } from "@/lib/auth/require-admin";
import { toFieldErrors, type ActionResult } from "@/lib/admin/schemas";

const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Add your name").max(120),
});

export async function updateProfile(input: z.input<typeof profileSchema>): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check your name.", fieldErrors: toFieldErrors(parsed.error) };

  const { error } = await admin.supabase.from("profiles").update({ full_name: parsed.data.full_name }).eq("id", admin.userId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin", "layout");
  return { ok: true, data: undefined };
}

const passwordSchema = z
  .object({
    current_password: z.string().min(1, "Enter your current password"),
    password: z.string().min(10, "Use at least 10 characters"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords don't match" });

export async function changePassword(input: z.input<typeof passwordSchema>): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the password fields.", fieldErrors: toFieldErrors(parsed.error) };

  // Confirm the current password before changing it.
  const {
    data: { user },
  } = await admin.supabase.auth.getUser();
  if (!user?.email) return { ok: false, error: NOT_AUTHORISED };

  const { error: signInError } = await admin.supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.current_password,
  });
  if (signInError) {
    return { ok: false, error: "Your current password is incorrect.", fieldErrors: { current_password: "Incorrect password" } };
  }

  const { error } = await admin.supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: error.message };

  return { ok: true, data: undefined };
}
