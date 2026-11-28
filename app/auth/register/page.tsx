import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { buttonClass } from "@/components/admin/ui";

export const metadata = { title: "Admin access | Cherith GeoSystems", robots: { index: false } };

/**
 * Public sign-up is closed. Admin accounts are created by an existing admin
 * (Supabase dashboard: Authentication › Users › Invite, then set
 * profiles.role = 'admin').
 */
export default function RegisterPage() {
  return (
    <AuthCard
      title="Admin access is by invitation"
      description="Accounts for the Cherith admin are created by an existing administrator. If you need access, ask them to invite you."
    >
      <Link href="/auth/login" className={buttonClass("primary", "md", "w-full")}>
        Go to sign in
      </Link>
    </AuthCard>
  );
}
