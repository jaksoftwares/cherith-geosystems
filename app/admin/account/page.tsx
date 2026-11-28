import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth/require-admin";
import { PageHeader } from "@/components/admin/ui";
import { AccountForms } from "@/components/admin/account-forms";

export const metadata = { title: "My account | Cherith Admin" };

export default async function AccountPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/auth/login");

  const { data: profile } = await admin.supabase.from("profiles").select("full_name, email").eq("id", admin.userId).single();

  return (
    <div>
      <PageHeader title="My account" description="Your name in the admin and your sign-in password." />
      <AccountForms fullName={profile?.full_name ?? ""} email={profile?.email ?? ""} />
    </div>
  );
}
