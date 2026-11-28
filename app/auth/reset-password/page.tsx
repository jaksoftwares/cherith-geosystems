"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { updatePassword } from "../actions";
import { AuthCard } from "@/components/auth/auth-card";
import { Button, ErrorNotice, Field, Input } from "@/components/admin/ui";

const MIN_LENGTH = 10;

export default function ResetPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setError(null);
    const password = formData.get("password") as string;
    const confirm = formData.get("confirm_password") as string;

    if (password.length < MIN_LENGTH) return setError(`Use at least ${MIN_LENGTH} characters.`);
    if (password !== confirm) return setError("The two passwords don't match.");

    setLoading(true);
    const result = await updatePassword(formData); // redirects to /admin on success
    if (result?.error) setError(result.error);
    setLoading(false);
  }

  return (
    <AuthCard title="Choose a new password" description="You'll be signed in once it's saved.">
      <form action={handleSubmit} className="space-y-4">
        {error && <ErrorNotice title="Couldn't save the password">{error}</ErrorNotice>}
        <Field label="New password" htmlFor="password" hint={`At least ${MIN_LENGTH} characters.`}>
          <Input id="password" name="password" type="password" required minLength={MIN_LENGTH} autoComplete="new-password" autoFocus />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm_password">
          <Input id="confirm_password" name="confirm_password" type="password" required autoComplete="new-password" />
        </Field>
        <Button type="submit" disabled={loading} className="w-full">
          {loading && <Loader2 className="animate-spin" />}
          Save password
        </Button>
      </form>
    </AuthCard>
  );
}
