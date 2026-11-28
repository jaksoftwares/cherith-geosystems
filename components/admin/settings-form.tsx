"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveSiteSettings } from "@/app/admin/settings/actions";
import { siteSettingsSchema, type SiteSettings } from "@/lib/site-settings";
import { Card, ErrorNotice, Field, Input } from "@/components/admin/ui";
import { FormFooter, applyFieldErrors, useUnsavedChanges } from "@/components/admin/form-kit";
import { useToast } from "@/components/admin/toast";

const STAT_FIELDS: { name: keyof SiteSettings; label: string; hint: string }[] = [
  { name: "experience_years", label: "Years of experience", hint: "Shown with a plus, e.g. 19+." },
  { name: "counties_covered", label: "Counties covered", hint: "Kenyan counties worked in." },
  { name: "projects_completed", label: "Projects completed", hint: "Shown with a plus, e.g. 400+." },
];

const SOCIAL_FIELDS: { name: keyof SiteSettings; label: string; placeholder: string }[] = [
  { name: "social_facebook", label: "Facebook", placeholder: "https://www.facebook.com/…" },
  { name: "social_instagram", label: "Instagram", placeholder: "https://www.instagram.com/…" },
  { name: "social_tiktok", label: "TikTok", placeholder: "https://www.tiktok.com/@…" },
  { name: "social_linkedin", label: "LinkedIn", placeholder: "https://www.linkedin.com/company/…" },
];

export function SettingsForm({ initial, lastSaved }: { initial: SiteSettings; lastSaved: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const [savedAt, setSavedAt] = useState<string | null>(lastSaved);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<SiteSettings>({ resolver: zodResolver(siteSettingsSchema), defaultValues: initial });

  useUnsavedChanges(isDirty && !isSubmitting);

  const onSubmit = async (values: SiteSettings) => {
    setFormError(null);
    const result = await saveSiteSettings(values);
    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      setFormError(result.error);
      return;
    }
    reset(values);
    setSavedAt(result.data.savedAt);
    toast("success", "Settings saved. The website now shows the new details.");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {formError && (
        <div className="mb-6">
          <ErrorNotice title="Couldn't save settings">{formError}</ErrorNotice>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Company">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Trading name" htmlFor="company_name" required error={errors.company_name?.message}>
                <Input id="company_name" {...register("company_name")} />
              </Field>
              <Field label="Registered name" htmlFor="company_full_name" error={errors.company_full_name?.message}>
                <Input id="company_full_name" {...register("company_full_name")} />
              </Field>
              <Field label="Tagline" htmlFor="tagline" error={errors.tagline?.message} className="sm:col-span-2">
                <Input id="tagline" {...register("tagline")} />
              </Field>
            </div>
          </Card>

          <Card title="Contact details" description="Shown in the website footer and on the Contact page.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Street address" htmlFor="address_line" required error={errors.address_line?.message} className="sm:col-span-2">
                <Input id="address_line" {...register("address_line")} />
              </Field>
              <Field label="Postal address and city" htmlFor="address_area" error={errors.address_area?.message} className="sm:col-span-2">
                <Input id="address_area" {...register("address_area")} />
              </Field>
              <Field label="Phone" htmlFor="office_phone" required error={errors.office_phone?.message}>
                <Input id="office_phone" type="tel" {...register("office_phone")} />
              </Field>
              <Field label="Email" htmlFor="office_email" required error={errors.office_email?.message}>
                <Input id="office_email" type="email" {...register("office_email")} />
              </Field>
              <Field label="Office hours" htmlFor="office_hours" error={errors.office_hours?.message} className="sm:col-span-2">
                <Input id="office_hours" {...register("office_hours")} />
              </Field>
            </div>
          </Card>

          <Card title="WhatsApp button" description="The green chat button on every page of the website. Leave the number empty to hide it.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="WhatsApp number" htmlFor="whatsapp_number" error={errors.whatsapp_number?.message} hint="The number that receives the chats.">
                <Input id="whatsapp_number" type="tel" {...register("whatsapp_number")} />
              </Field>
              <Field label="Greeting" htmlFor="whatsapp_message" error={errors.whatsapp_message?.message} hint="Pre-filled for the visitor. They can change it before sending." className="sm:col-span-2">
                <Input id="whatsapp_message" {...register("whatsapp_message")} />
              </Field>
            </div>
          </Card>

          <Card title="Social profiles" description="Shown in the footer and on the Contact page. Leave a field empty to hide that network.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {SOCIAL_FIELDS.map((f) => (
              <Field key={f.name} label={f.label} htmlFor={f.name} error={errors[f.name]?.message}>
                <Input id={f.name} type="url" placeholder={f.placeholder} {...register(f.name)} />
              </Field>
            ))}
          </div>
        </Card>
        </div>

        <Card title="Headline numbers" description="The three stats in the home page hero.">
          <div className="space-y-4">
            {STAT_FIELDS.map((f) => (
              <Field key={f.name} label={f.label} htmlFor={f.name} hint={f.hint} error={errors[f.name]?.message}>
                <Input id={f.name} type="number" min={0} step={1} {...register(f.name, { valueAsNumber: true })} />
              </Field>
            ))}
          </div>
        </Card>
      </div>

      <FormFooter isSubmitting={isSubmitting} isDirty={isDirty} savedAt={savedAt} submitLabel="Save settings" cancelHref="/admin" />
    </form>
  );
}
