"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { saveService } from "@/app/admin/services/actions";
import type { Service, ServiceCategory } from "@/lib/api/services";
import { serviceSchema, slugify, type ServiceInput, type ServiceValues } from "@/lib/admin/schemas";
import { Button, Card, ErrorNotice, Field, Input, Select, Textarea, iconButtonClass } from "@/components/admin/ui";
import { FormFooter, ImageField, MarkdownField, applyFieldErrors, useUnsavedChanges } from "@/components/admin/form-kit";
import { useToast } from "@/components/admin/toast";

interface ServiceFormProps {
  service?: Service;
  categories: ServiceCategory[];
}

export function ServiceForm({ service, categories }: ServiceFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [slugEdited, setSlugEdited] = useState(Boolean(service));

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ServiceInput, unknown, ServiceValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      title: service?.title ?? "",
      slug: service?.slug ?? "",
      category_id: service?.category_id ?? categories[0]?.id ?? "",
      short_description: service?.short_description ?? "",
      content: service?.content ?? "",
      image_url: service?.image_url ?? "",
      position: service?.position ?? 0,
      sub_services: service?.sub_services ?? [],
    },
  });

  const subServices = useFieldArray({ control, name: "sub_services" });
  useUnsavedChanges(isDirty && !isSubmitting);

  const onSubmit = async (values: ServiceValues) => {
    setFormError(null);
    const result = await saveService(service?.id ?? null, values);
    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      setFormError(result.error);
      return;
    }

    reset(values);
    setSavedAt(new Date().toISOString());
    toast("success", service ? "Service saved." : "Service created.");
    if (!service || result.data.slug !== service.slug) {
      router.replace(`/admin/services/${result.data.slug}`);
    }
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {formError && (
        <div className="mb-6">
          <ErrorNotice title="Couldn't save the service">{formError}</ErrorNotice>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Details">
            <div className="space-y-4">
              <Field label="Title" htmlFor="title" required error={errors.title?.message}>
                <Input
                  id="title"
                  placeholder="e.g. Land (Cadastral) Surveys"
                  aria-invalid={!!errors.title}
                  {...register("title", {
                    onChange: (e) => {
                      if (!slugEdited) setValue("slug", slugify(e.target.value), { shouldDirty: true });
                    },
                  })}
                />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="URL slug" htmlFor="slug" required error={errors.slug?.message} hint="The address of the page: /services/your-slug">
                  <Input
                    id="slug"
                    aria-invalid={!!errors.slug}
                    {...register("slug", { onChange: () => setSlugEdited(true) })}
                  />
                </Field>
                <Field label="Category" htmlFor="category_id" required error={errors.category_id?.message}>
                  <Select id="category_id" aria-invalid={!!errors.category_id} {...register("category_id")}>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field
                label="Short description"
                htmlFor="short_description"
                required
                error={errors.short_description?.message}
                hint="Shown on the services grid. One or two sentences."
              >
                <Textarea id="short_description" rows={3} aria-invalid={!!errors.short_description} {...register("short_description")} />
              </Field>
            </div>
          </Card>

          <Card
            title="Sub-services"
            description="The individual offerings listed on the service page, each with its own image."
            actions={
              <Button variant="secondary" size="sm" onClick={() => subServices.append({ name: "", image: "" })}>
                <Plus /> Add
              </Button>
            }
          >
            {subServices.fields.length === 0 ? (
              <p className="py-4 text-center text-caption text-gray-500">No sub-services yet.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {subServices.fields.map((field, index) => (
                  <li key={field.id} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
                    <Controller
                      control={control}
                      name={`sub_services.${index}.image`}
                      render={({ field: imageField, fieldState }) => (
                        <ImageField
                          value={imageField.value ?? ""}
                          onChange={(img) => imageField.onChange(img?.url ?? "")}
                          folder="services"
                          aspect="aspect-[4/3]"
                          className="w-32 flex-shrink-0"
                          invalid={!!fieldState.error}
                        />
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <Field
                        label="Name"
                        htmlFor={`sub-${index}`}
                        error={errors.sub_services?.[index]?.name?.message ?? errors.sub_services?.[index]?.image?.message}
                      >
                        <Input id={`sub-${index}`} aria-invalid={!!errors.sub_services?.[index]?.name} {...register(`sub_services.${index}.name`)} />
                      </Field>
                    </div>
                    <button
                      type="button"
                      onClick={() => subServices.remove(index)}
                      className={iconButtonClass("danger", "mt-6")}
                      aria-label="Remove sub-service"
                      title="Remove"
                    >
                      <Trash2 />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Page content" description="The full write-up shown on the service page. Markdown is supported.">
            <Controller
              control={control}
              name="content"
              render={({ field }) => <MarkdownField value={field.value ?? ""} onChange={field.onChange} imageFolder="services" />}
            />
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Cover image">
            <Controller
              control={control}
              name="image_url"
              render={({ field, fieldState }) => (
                <Field label="Image" error={fieldState.error?.message} hint="Landscape, at least 1600 px wide.">
                  <ImageField value={field.value} onChange={(img) => field.onChange(img?.url ?? "")} folder="services" invalid={!!fieldState.error} />
                </Field>
              )}
            />
          </Card>

          <Card title="Display">
            <Field label="Order" htmlFor="position" error={errors.position?.message} hint="Lower numbers appear first on the website.">
              <Input id="position" type="number" min={0} step={1} aria-invalid={!!errors.position} {...register("position", { valueAsNumber: true })} />
            </Field>
          </Card>
        </div>
      </div>

      <FormFooter
        isSubmitting={isSubmitting}
        isDirty={isDirty}
        savedAt={savedAt}
        submitLabel={service ? "Save changes" : "Create service"}
        cancelHref="/admin/services"
      />
    </form>
  );
}
