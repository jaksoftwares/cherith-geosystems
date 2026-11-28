"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { resetPassword } from "../actions";
import { AuthCard } from "@/components/auth/auth-card";
import { Button, ErrorNotice, Field, Input } from "@/components/admin/ui";

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    const result = await resetPassword(formData);
    if (result?.error) setError(result.error);
    else setSentTo(formData.get("email") as string);
    setLoading(false);
  }

  return (
    <AuthCard
      title="Reset your password"
      description={sentTo ? undefined : "Enter your email and we'll send you a link to choose a new password."}
      footer={
        <Link href="/auth/login" className="hover:text-brand-blue">
          Back to sign in
        </Link>
      }
    >
      {sentTo ? (
        <div className="flex items-start gap-3 rounded-control border border-emerald-200 bg-emerald-50 px-4 py-3 text-body text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <p>
            If an account exists for <span className="font-medium">{sentTo}</span>, a reset link is on its way. Check your inbox and spam folder.
          </p>
        </div>
      ) : (
        <form action={handleSubmit} className="space-y-4">
          {error && <ErrorNotice title="Couldn't send the link">{error}</ErrorNotice>}
          <Field label="Email" htmlFor="email">
            <Input id="email" name="email" type="email" required autoComplete="email" autoFocus />
          </Field>
          <Button type="submit" disabled={loading} className="w-full">
            {loading && <Loader2 className="animate-spin" />}
            Send reset link
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
