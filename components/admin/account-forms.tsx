"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { changePassword, updateProfile } from "@/app/admin/account/actions";
import { Button, Card, ErrorNotice, Field, Input } from "@/components/admin/ui";
import { applyFieldErrors } from "@/components/admin/form-kit";
import { useToast } from "@/components/admin/toast";

export function AccountForms({ fullName, email }: { fullName: string; email: string }) {
  return (
    <div className="grid max-w-3xl grid-cols-1 gap-6">
      <ProfileForm fullName={fullName} email={email} />
      <PasswordForm />
    </div>
  );
}

function ProfileForm({ fullName, email }: { fullName: string; email: string }) {
  const router = useRouter();
  const toast = useToast();
  const [error, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({ defaultValues: { full_name: fullName } });

  const onSubmit = async (values: { full_name: string }) => {
    setFormError(null);
    const result = await updateProfile(values);
    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      setFormError(result.error);
      return;
    }
    reset(values);
    toast("success", "Name updated.");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Card title="Profile">
        <div className="space-y-4">
          {error && <ErrorNotice title="Couldn't save">{error}</ErrorNotice>}
          <Field label="Full name" htmlFor="full_name" required error={errors.full_name?.message}>
            <Input id="full_name" autoComplete="name" {...register("full_name")} />
          </Field>
          <Field label="Email" htmlFor="email" hint="Your sign-in email. Ask a developer to change it.">
            <Input id="email" value={email} disabled readOnly />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" disabled={!isDirty || isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              Save name
            </Button>
          </div>
        </div>
      </Card>
    </form>
  );
}

type PasswordValues = { current_password: string; password: string; confirm: string };

function PasswordForm() {
  const toast = useToast();
  const [error, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({ defaultValues: { current_password: "", password: "", confirm: "" } });

  const onSubmit = async (values: PasswordValues) => {
    setFormError(null);
    const result = await changePassword(values);
    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      setFormError(result.error);
      return;
    }
    reset();
    toast("success", "Password changed.");
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Card title="Password">
        <div className="space-y-4">
          {error && <ErrorNotice title="Couldn't change the password">{error}</ErrorNotice>}
          <Field label="Current password" htmlFor="current_password" required error={errors.current_password?.message}>
            <Input id="current_password" type="password" autoComplete="current-password" {...register("current_password")} />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="New password" htmlFor="password" required error={errors.password?.message} hint="At least 10 characters.">
              <Input id="password" type="password" autoComplete="new-password" {...register("password")} />
            </Field>
            <Field label="Confirm new password" htmlFor="confirm" required error={errors.confirm?.message}>
              <Input id="confirm" type="password" autoComplete="new-password" {...register("confirm")} />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              Change password
            </Button>
          </div>
        </div>
      </Card>
    </form>
  );
}
