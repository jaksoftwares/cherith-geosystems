import { createClient } from "@/lib/supabase/server";

export type AdminContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
};

/**
 * Returns a Supabase client for the signed-in admin, or null if the caller is
 * not signed in or not an admin.
 *
 * Call this first in every admin server action and admin API route. Server
 * actions can be invoked from any route, so the /admin proxy check alone does
 * not protect them.
 */
export async function getAdmin(): Promise<AdminContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return null;

  return { supabase, userId: user.id };
}

export const NOT_AUTHORISED = "You need to be signed in as an admin to do this.";
