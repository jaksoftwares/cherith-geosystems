import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth/require-admin";
import { mergeSettings } from "@/lib/site-settings";
import { ErrorNotice, PageHeader } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";

export const metadata = { title: "Site settings | Cherith Admin" };

export default async function SettingsPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/auth/login");

  const { data, error } = await admin.supabase.from("site_settings").select("key, value, updated_at");
  const lastSaved = (data ?? [])
    .map((r) => r.updated_at as string | null)
    .filter(Boolean)
    .sort()
    .at(-1);

  return (
    <div>
      <PageHeader title="Site settings" description="Company details and headline numbers used across the website." />
      {error && (
        <div className="mb-6">
          <ErrorNotice title="Couldn't load saved settings">Showing the website defaults. {error.message}</ErrorNotice>
        </div>
      )}
      <SettingsForm initial={mergeSettings(data)} lastSaved={lastSaved ?? null} />
    </div>
  );
}
