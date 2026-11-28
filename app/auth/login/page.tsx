"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { login } from "../actions";
import { VerificationModal } from "@/components/admin/verification-modal";
import { AuthCard } from "@/components/auth/auth-card";
import { Button, ErrorNotice, Field, Input } from "@/components/admin/ui";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPendingEmail(formData.get("email") as string);
    setLoading(true);
    setError(null);

    formData.set("next", new URLSearchParams(window.location.search).get("next") ?? "");
    const result = await login(formData);

    if (result?.error === "verification_required") {
      setShowVerifyModal(true);
    } else if (result?.error) {
      setError(result.error === "Invalid login credentials" ? "That email and password don't match." : result.error);
    }
    setLoading(false);
  }

  return (
    <AuthCard title="Sign in" description="Cherith GeoSystems admin" footer={<Link href="/" className="hover:text-brand-blue">Back to the website</Link>}>
      <VerificationModal isOpen={showVerifyModal} onClose={() => setShowVerifyModal(false)} email={pendingEmail} />

      <form action={handleSubmit} className="space-y-4">
        {error && <ErrorNotice title="Couldn't sign in">{error}</ErrorNotice>}

        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" required autoComplete="email" autoFocus />
        </Field>

        <Field label="Password" htmlFor="password">
          <div className="relative">
            <Input id="password" name="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" className="pr-10" />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-700"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <div className="flex justify-end">
          <Link href="/auth/forgot-password" className="text-caption font-medium text-brand-blue hover:underline">
            Forgot your password?
          </Link>
        </div>

        <Button type="submit" disabled={loading} className="w-full">
          {loading && <Loader2 className="animate-spin" />}
          Sign in
        </Button>
      </form>
    </AuthCard>
  );
}
