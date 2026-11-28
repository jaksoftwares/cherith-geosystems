"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveBlogPost } from "@/app/admin/blog/actions";
import { getPostStatus, type PostStatus } from "@/app/admin/blog/status";
import { BLOG_CATEGORIES, blogSchema, slugify, type BlogInput, type BlogValues } from "@/lib/admin/schemas";
import { Card, ErrorNotice, Field, Input, Select, Textarea } from "@/components/admin/ui";
import { FormFooter, ImageField, MarkdownField, applyFieldErrors, useUnsavedChanges } from "@/components/admin/form-kit";
import { useToast } from "@/components/admin/toast";
import { cn } from "@/lib/cn";

export type BlogPostRow = {
  id: string;
  title: string;
  slug: string;
  content: string | null;
  excerpt: string | null;
  cover_image_url: string | null;
  category: string | null;
  author: string | null;
  tags: string[] | null;
  featured: boolean | null;
  seo_title: string | null;
  meta_description: string | null;
  published: boolean | null;
  published_at: string | null;
  scheduled_for: string | null;
  updated_at?: string | null;
};

/** Formats an ISO date for <input type="datetime-local"> in the browser's timezone. */
function toLocalInputValue(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const STATUS_OPTIONS: { value: PostStatus; label: string; hint: string }[] = [
  { value: "draft", label: "Draft", hint: "Only visible here in the admin." },
  { value: "published", label: "Published", hint: "Live on the website now." },
  { value: "scheduled", label: "Scheduled", hint: "Goes live automatically at the time you pick." },
];

export function BlogForm({ post }: { post?: BlogPostRow }) {
  const router = useRouter();
  const toast = useToast();
  const [savedAt, setSavedAt] = useState<string | null>(post?.updated_at ?? null);
  const [formError, setFormError] = useState<string | null>(null);
  const [slugEdited, setSlugEdited] = useState(Boolean(post));
  const [liveStatus, setLiveStatus] = useState<PostStatus>(
    post ? getPostStatus({ published: post.published ?? false, published_at: post.published_at }) : "draft"
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<BlogInput, unknown, BlogValues>({
    resolver: zodResolver(blogSchema),
    defaultValues: {
      title: post?.title ?? "",
      slug: post?.slug ?? "",
      content: post?.content ?? "",
      excerpt: post?.excerpt ?? "",
      cover_image_url: post?.cover_image_url ?? "",
      category: post?.category ?? BLOG_CATEGORIES[0].value,
      author: post?.author ?? "Cherith Team",
      tags: post?.tags?.join(", ") ?? "",
      featured: post?.featured ?? false,
      seo_title: post?.seo_title ?? "",
      meta_description: post?.meta_description ?? "",
      status: liveStatus,
      scheduled_for: liveStatus === "scheduled" ? toLocalInputValue(post?.scheduled_for ?? post?.published_at) : "",
    },
  });

  useUnsavedChanges(isDirty && !isSubmitting);

  const [title, slug, status, seoTitle, metaDescription, excerpt] = useWatch({
    control,
    name: ["title", "slug", "status", "seo_title", "meta_description", "excerpt"],
  });

  const submitLabel =
    status === "scheduled"
      ? "Schedule post"
      : status === "published"
        ? liveStatus === "published"
          ? "Update post"
          : "Publish now"
        : liveStatus === "draft"
          ? "Save draft"
          : "Unpublish and save";

  const onSubmit = async (values: BlogValues) => {
    if (liveStatus === "published" && values.status === "draft") {
      if (!window.confirm("This takes the post off the website. Continue?")) return;
    }
    setFormError(null);

    // datetime-local has no timezone: convert with the editor's local time.
    const payload: BlogValues = {
      ...values,
      scheduled_for: values.status === "scheduled" ? new Date(values.scheduled_for).toISOString() : "",
    };

    const result = await saveBlogPost(post?.id ?? null, payload);
    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      setFormError(result.error);
      return;
    }

    reset(values);
    setLiveStatus(values.status);
    setSavedAt(result.data.savedAt);
    toast(
      "success",
      values.status === "published" ? "Post is live." : values.status === "scheduled" ? "Post scheduled." : "Draft saved."
    );
    if (!post) router.replace(`/admin/blog/${result.data.id}/edit`);
    router.refresh();
  };

  const previewTitle = seoTitle || title || "Post title";
  const previewDescription = metaDescription || excerpt || "A summary is generated from the article when you leave this blank.";

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {formError && (
        <div className="mb-6">
          <ErrorNotice title="Couldn't save the post">{formError}</ErrorNotice>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Article">
            <div className="space-y-4">
              <Field label="Title" htmlFor="title" required error={errors.title?.message}>
                <Input
                  id="title"
                  placeholder="e.g. Why land surveys matter before you buy"
                  aria-invalid={!!errors.title}
                  {...register("title", {
                    onChange: (e) => {
                      if (!slugEdited) setValue("slug", slugify(e.target.value), { shouldDirty: true });
                    },
                  })}
                />
              </Field>
              <Field label="URL slug" htmlFor="slug" required error={errors.slug?.message} hint={`/blogs/${slug || "your-slug"}`}>
                <Input id="slug" aria-invalid={!!errors.slug} {...register("slug", { onChange: () => setSlugEdited(true) })} />
              </Field>
              <Controller
                control={control}
                name="content"
                render={({ field, fieldState }) => (
                  <Field label="Content" required error={fieldState.error?.message} hint="Reading time is worked out when you save.">
                    <MarkdownField
                      value={field.value}
                      onChange={field.onChange}
                      imageFolder="blog"
                      height={520}
                      placeholder="Start writing… Use the toolbar for headings, lists and links."
                      invalid={!!fieldState.error}
                    />
                  </Field>
                )}
              />
            </div>
          </Card>

          <Card title="Search and sharing" description="Optional. Anything left blank is filled in from the article.">
            <div className="space-y-4">
              <div className="rounded-control border border-gray-200 bg-white p-4">
                <p className="truncate text-caption text-gray-500">cherith.co.ke › blogs › {slug || "your-slug"}</p>
                <p className="mt-0.5 line-clamp-1 text-lg text-[#1a0dab]">{previewTitle}</p>
                <p className="mt-0.5 line-clamp-2 text-body text-gray-600">{previewDescription}</p>
              </div>
              <Field label="Summary" htmlFor="excerpt" error={errors.excerpt?.message} hint="Shown on the blog list and cards.">
                <Textarea id="excerpt" rows={2} {...register("excerpt")} />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Search title" htmlFor="seo_title" error={errors.seo_title?.message} hint="Defaults to the post title.">
                  <Input id="seo_title" {...register("seo_title")} />
                </Field>
                <Field label="Search description" htmlFor="meta_description" error={errors.meta_description?.message} hint="About 150–160 characters.">
                  <Input id="meta_description" {...register("meta_description")} />
                </Field>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Status">
            <fieldset className="space-y-2">
              <legend className="sr-only">Status</legend>
              {STATUS_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-control border px-3 py-2.5 transition-colors",
                    status === opt.value ? "border-brand-blue bg-brand-blue/5" : "border-gray-200 hover:bg-gray-50"
                  )}
                >
                  <input type="radio" value={opt.value} className="mt-0.5 h-4 w-4 text-brand-blue" {...register("status")} />
                  <span>
                    <span className="block text-label text-gray-900">{opt.label}</span>
                    <span className="block text-caption text-gray-500">{opt.hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {status === "scheduled" && (
              <Field label="Go live at" htmlFor="scheduled_for" required error={errors.scheduled_for?.message} className="mt-4" hint="Your local time.">
                <Input id="scheduled_for" type="datetime-local" aria-invalid={!!errors.scheduled_for} {...register("scheduled_for")} />
              </Field>
            )}
            <label className="mt-4 flex items-start gap-3 border-t border-gray-100 pt-4">
              <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-blue" {...register("featured")} />
              <span>
                <span className="block text-label text-gray-900">Featured post</span>
                <span className="block text-caption text-gray-500">Highlighted at the top of the blog.</span>
              </span>
            </label>
          </Card>

          <Card title="Cover image">
            <Controller
              control={control}
              name="cover_image_url"
              render={({ field }) => (
                <ImageField value={field.value ?? ""} onChange={(img) => field.onChange(img?.url ?? "")} folder="blog" allowRemove />
              )}
            />
          </Card>

          <Card title="Details">
            <div className="space-y-4">
              <Field label="Category" htmlFor="category" error={errors.category?.message}>
                <Select id="category" {...register("category")}>
                  {post?.category && !BLOG_CATEGORIES.some((c) => c.value === post.category) && (
                    <option value={post.category}>{post.category}</option>
                  )}
                  {BLOG_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Author" htmlFor="author" required error={errors.author?.message}>
                <Input id="author" {...register("author")} />
              </Field>
              <Field label="Tags" htmlFor="tags" hint="Separate with commas, e.g. survey, gis, drone">
                <Input id="tags" {...register("tags")} />
              </Field>
            </div>
          </Card>
        </div>
      </div>

      <FormFooter isSubmitting={isSubmitting} isDirty={isDirty} savedAt={savedAt} submitLabel={submitLabel} cancelHref="/admin/blog" />
    </form>
  );
}
