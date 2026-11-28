import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AuthProvider, type Profile } from "@/components/providers/auth-provider";
import { ToastProvider } from "@/components/admin/toast";
import { AdminShell } from "@/components/admin/shell";
import { countAllUnread } from "@/lib/admin/leads";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, avatar_url")
    .eq("id", user.id)
    .single<Profile>();

  // The proxy already guards /admin; this is a second check in case it is bypassed.
  if (!profile || profile.role !== "admin") redirect("/");

  const unreadCount = await countAllUnread(supabase);

  return (
    <AuthProvider initialProfile={profile}>
      <ToastProvider>
        <AdminShell unreadCount={unreadCount}>{children}</AdminShell>
      </ToastProvider>
    </AuthProvider>
  );
}
