"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { saveProject } from "@/app/admin/projects/actions";
import type { Project } from "@/lib/api/projects";
import { PROJECT_CATEGORIES, projectSchema, slugify, type ProjectInput, type ProjectValues } from "@/lib/admin/schemas";
import { uploadImage } from "@/lib/admin/upload";
import { Button, Card, ErrorNotice, Field, Input, Select, Textarea, iconButtonClass } from "@/components/admin/ui";
import { FormFooter, ImageField, MarkdownField, applyFieldErrors, useUnsavedChanges } from "@/components/admin/form-kit";
import { useToast } from "@/components/admin/toast";

export function ProjectForm({ project }: { project?: Project }) {
  const router = useRouter();
  const toast = useToast();
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [slugEdited, setSlugEdited] = useState(Boolean(project));

  // Keep a legacy category value selectable even if it's no longer in the standard list.
  const categories: string[] = [...PROJECT_CATEGORIES];
  if (project?.category && !categories.includes(project.category)) categories.push(project.category);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProjectInput, unknown, ProjectValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      title: project?.title ?? "",
      slug: project?.slug ?? "",
      category: project?.category ?? PROJECT_CATEGORIES[0],
      year: project?.year ?? String(new Date().getFullYear()),
      client: project?.client ?? "",
      location: project?.location ?? "",
      featured: project?.featured ?? false,
      description: project?.description ?? "",
      full_description: project?.full_description ?? "",
      image_url: project?.image_url ?? "",
      image_public_id: project?.image_public_id ?? null,
      gallery: project?.gallery ?? [],
      technical_specs: project?.technical_specs ?? [],
    },
  });

  const specs = useFieldArray({ control, name: "technical_specs" });
  const gallery = useFieldArray({ control, name: "gallery" });
  useUnsavedChanges(isDirty && !isSubmitting);

  async function addGalleryImages(files: FileList | null) {
    if (!files?.length) return;
    setGalleryUploading(true);
    try {
      for (const file of Array.from(files)) {
        try {
          gallery.append(await uploadImage(file, "projects"));
        } catch (err) {
          toast("error", err instanceof Error ? err.message : `Couldn't upload ${file.name}.`);
        }
      }
    } finally {
      setGalleryUploading(false);
      if (galleryInput.current) galleryInput.current.value = "";
    }
  }

  const onSubmit = async (values: ProjectValues) => {
    setFormError(null);
    const result = await saveProject(project?.id ?? null, values);
    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      setFormError(result.error);
      return;
    }

    reset(values);
    setSavedAt(new Date().toISOString());
    toast("success", project ? "Project saved." : "Project created.");
    if (!project || result.data.slug !== project.slug) {
      router.replace(`/admin/projects/${result.data.slug}`);
    }
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {formError && (
        <div className="mb-6">
          <ErrorNotice title="Couldn't save the project">{formError}</ErrorNotice>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Details">
            <div className="space-y-4">
              <Field label="Title" htmlFor="title" required error={errors.title?.message}>
                <Input
                  id="title"
                  placeholder="e.g. JKIA Topographical Survey"
                  aria-invalid={!!errors.title}
                  {...register("title", {
                    onChange: (e) => {
                      if (!slugEdited) setValue("slug", slugify(e.target.value), { shouldDirty: true });
                    },
                  })}
                />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="URL slug" htmlFor="slug" required error={errors.slug?.message} hint="/projects/your-slug">
                  <Input id="slug" aria-invalid={!!errors.slug} {...register("slug", { onChange: () => setSlugEdited(true) })} />
                </Field>
                <Field label="Category" htmlFor="category" required error={errors.category?.message}>
                  <Select id="category" {...register("category")}>
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Client" htmlFor="client" error={errors.client?.message}>
                  <Input id="client" placeholder="e.g. Kenya Airports Authority" {...register("client")} />
                </Field>
                <Field label="Location" htmlFor="location" error={errors.location?.message}>
                  <Input id="location" placeholder="e.g. Nairobi, Kenya" {...register("location")} />
                </Field>
                <Field label="Year" htmlFor="year" required error={errors.year?.message}>
                  <Input id="year" inputMode="numeric" maxLength={4} aria-invalid={!!errors.year} {...register("year")} />
                </Field>
              </div>

              <Field
                label="Short description"
                htmlFor="description"
                required
                error={errors.description?.message}
                hint="Shown on project cards. One or two sentences."
              >
                <Textarea id="description" rows={3} aria-invalid={!!errors.description} {...register("description")} />
              </Field>
            </div>
          </Card>

          <Card title="Case study" description="The full write-up on the project page. Markdown is supported.">
            <Controller
              control={control}
              name="full_description"
              render={({ field }) => <MarkdownField value={field.value ?? ""} onChange={field.onChange} imageFolder="projects" height={360} />}
            />
          </Card>

          <Card
            title="Technical specs"
            description="Key facts shown as a list, e.g. Area covered: 450 hectares."
            actions={
              <Button variant="secondary" size="sm" onClick={() => specs.append({ label: "", value: "" })}>
                <Plus /> Add
              </Button>
            }
          >
            {specs.fields.length === 0 ? (
              <p className="py-4 text-center text-caption text-gray-500">No specs yet.</p>
            ) : (
              <div className="space-y-3">
                {specs.fields.map((field, index) => (
                  <div key={field.id} className="flex items-start gap-3">
                    <Input
                      aria-label="Label"
                      placeholder="Label, e.g. Area covered"
                      aria-invalid={!!errors.technical_specs?.[index]?.label}
                      {...register(`technical_specs.${index}.label`)}
                    />
                    <Input
                      aria-label="Value"
                      placeholder="Value, e.g. 450 hectares"
                      aria-invalid={!!errors.technical_specs?.[index]?.value}
                      {...register(`technical_specs.${index}.value`)}
                    />
                    <button type="button" onClick={() => specs.remove(index)} className={iconButtonClass("danger", "mt-0.5 flex-shrink-0")} aria-label="Remove spec" title="Remove">
                      <Trash2 />
                    </button>
                  </div>
                ))}
                {errors.technical_specs && <p className="text-caption text-brand-red">Fill in or remove the empty specs.</p>}
              </div>
            )}
          </Card>

          <Card
            title="Gallery"
            description="Optional extra photos for the project page."
            actions={
              <Button variant="secondary" size="sm" onClick={() => galleryInput.current?.click()} disabled={galleryUploading}>
                {galleryUploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
                {galleryUploading ? "Uploading…" : "Add photos"}
              </Button>
            }
          >
            <input
              ref={galleryInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              multiple
              className="hidden"
              onChange={(e) => addGalleryImages(e.target.files)}
            />
            {gallery.fields.length === 0 ? (
              <p className="py-4 text-center text-caption text-gray-500">No gallery photos.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {gallery.fields.map((img, index) => (
                  <li key={img.id} className="group relative aspect-square overflow-hidden rounded-control border border-gray-200 bg-gray-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => gallery.remove(index)}
                      className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/90 text-gray-700 shadow-sm hover:bg-brand-red hover:text-white"
                      aria-label="Remove photo"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Cover image">
            <Controller
              control={control}
              name="image_url"
              render={({ field, fieldState }) => (
                <Field label="Image" error={fieldState.error?.message} hint="Used on cards and the project hero. 16:9, at least 1600 px wide.">
                  <ImageField
                    value={field.value}
                    onChange={(img) => {
                      field.onChange(img?.url ?? "");
                      setValue("image_public_id", img?.public_id ?? null, { shouldDirty: true });
                    }}
                    folder="projects"
                    invalid={!!fieldState.error}
                  />
                </Field>
              )}
            />
          </Card>

          <Card title="Visibility">
            <label className="flex items-start gap-3">
              <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-blue" {...register("featured")} />
              <span>
                <span className="block text-label text-gray-900">Featured project</span>
                <span className="block text-caption text-gray-500">Shown in the featured section on the home and projects pages.</span>
              </span>
            </label>
          </Card>
        </div>
      </div>

      <FormFooter
        isSubmitting={isSubmitting}
        isDirty={isDirty}
        savedAt={savedAt}
        submitLabel={project ? "Save changes" : "Create project"}
        cancelHref="/admin/projects"
        disabled={galleryUploading}
      />
    </form>
  );
}
