"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { formatDistanceToNow } from "date-fns";
import { CheckCircle2, Circle, History } from "lucide-react";
import { saveBlogPost } from "@/app/admin/blog/actions";
import { getPostStatus, type PostStatus } from "@/app/admin/blog/status";
import { BLOG_CATEGORIES, blogSchema, slugify, type BlogInput, type BlogValues } from "@/lib/admin/schemas";
import { Button, Card, ErrorNotice, Field, Input, Select, Textarea } from "@/components/admin/ui";
import { FormFooter, ImageField, applyFieldErrors, useUnsavedChanges } from "@/components/admin/form-kit";
import { ArticleEditor, countWords } from "@/components/admin/article-editor";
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

/**
 * Gentle length guidance: "42 / 60", turning amber with a short note once past
 * the recommended length. Never blocks saving.
 */
function CharCount({ value, recommended, note }: { value: string; recommended: number; note: string }) {
  const n = value.length;
  const over = n > recommended;
  return (
    <span className={cn("flex-shrink-0 tabular-nums", over ? "text-amber-700" : "text-gray-400")} aria-live="polite">
      {n} / {recommended}
      {over && <span className="ml-1 font-normal">· {note}</span>}
    </span>
  );
}

type DraftBackup = { values: BlogInput; savedAt: string };

export function BlogForm({ post, aside }: { post?: BlogPostRow; aside?: React.ReactNode }) {
  const router = useRouter();
  const toast = useToast();
  const draftKey = `cherith-blog-draft:${post?.id ?? "new"}`;
  const [savedAt, setSavedAt] = useState<string | null>(post?.updated_at ?? null);
  const [formError, setFormError] = useState<string | null>(null);
  const [slugEdited, setSlugEdited] = useState(Boolean(post));
  const [backup, setBackup] = useState<DraftBackup | null>(null);
  const [liveStatus, setLiveStatus] = useState<PostStatus>(
    post ? getPostStatus({ published: post.published ?? false, published_at: post.published_at }) : "draft"
  );
  const formRef = useRef<HTMLFormElement>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    getValues,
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
      author: post?.author ?? "Cherith GeoSystems",
      tags: post?.tags?.join(", ") ?? "",
      featured: post?.featured ?? false,
      seo_title: post?.seo_title ?? "",
      meta_description: post?.meta_description ?? "",
      status: liveStatus,
      scheduled_for: liveStatus === "scheduled" ? toLocalInputValue(post?.scheduled_for ?? post?.published_at) : "",
    },
  });

  useUnsavedChanges(isDirty && !isSubmitting);

  const values = useWatch({ control }) as BlogInput;
  const title = values.title ?? "";
  const slug = values.slug ?? "";
  const status = values.status;
  const seoTitle = values.seo_title ?? "";
  const metaDescription = values.meta_description ?? "";
  const excerpt = values.excerpt ?? "";
  const content = values.content ?? "";
  const coverImage = values.cover_image_url ?? "";

  /* ── Offer a backup saved in this browser, if newer than the saved post ── */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const stored = JSON.parse(raw) as DraftBackup;
      const newerThanServer = !post?.updated_at || new Date(stored.savedAt) > new Date(post.updated_at);
      const differs = JSON.stringify(stored.values) !== JSON.stringify(getValues());
      // Depends on browser storage, so it can only run after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (newerThanServer && differs) setBackup(stored);
      else localStorage.removeItem(draftKey);
    } catch {
      /* storage unavailable */
    }
    // Run once on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Autosave a backup while editing ── */
  useEffect(() => {
    if (!isDirty) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify({ values: getValues(), savedAt: new Date().toISOString() }));
      } catch {
        /* storage full or blocked */
      }
    }, 800);
    return () => clearTimeout(t);
  }, [values, isDirty, draftKey, getValues]);

  /* ── Ctrl/Cmd + S saves ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ── Before you publish ── */
  const words = countWords(content);
  const imagesWithoutAlt = (content.match(/!\[\s*\]\((?!\s*\))/g) ?? []).length;
  const checklist = [
    { label: "A clear title (at least 20 characters)", done: title.trim().length >= 20, important: true },
    { label: "A cover image", done: Boolean(coverImage), important: true },
    { label: "At least 300 words", done: words >= 300, important: true },
    { label: "Section headings (##) to break up the text", done: /^##\s/m.test(content), important: false },
    {
      label: "Every image has a description",
      done: imagesWithoutAlt === 0,
      important: false,
      hint: imagesWithoutAlt ? `${imagesWithoutAlt} image${imagesWithoutAlt > 1 ? "s" : ""} missing one: type it between the [ ]` : undefined,
    },
    { label: "A summary for the blog list", done: excerpt.trim().length >= 50, important: false },
    { label: "A search description (about 120–160 characters)", done: metaDescription.length >= 100, important: false },
    { label: "A link to a service or the contact page", done: /\]\(\/(services|contact)/.test(content), important: false },
  ];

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

  const onSubmit = async (v: BlogValues) => {
    if (liveStatus === "published" && v.status === "draft") {
      if (!window.confirm("This takes the post off the website. Continue?")) return;
    }
    if (v.status !== "draft" && liveStatus === "draft" && checklist.some((c) => !c.done && c.important)) {
      if (!window.confirm("Some important items in “Before you publish” aren't done yet. Continue anyway?")) return;
    }
    setFormError(null);

    const payload: BlogValues = {
      ...v,
      scheduled_for: v.status === "scheduled" ? new Date(v.scheduled_for).toISOString() : "",
    };

    const result = await saveBlogPost(post?.id ?? null, payload);
    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      setFormError(result.error);
      return;
    }

    try {
      localStorage.removeItem(draftKey);
    } catch {
      /* ignore */
    }
    setBackup(null);
    reset(v);
    setLiveStatus(v.status);
    setSavedAt(result.data.savedAt);
    toast("success", v.status === "published" ? "Post is live." : v.status === "scheduled" ? "Post scheduled." : "Draft saved.");
    if (!post) router.replace(`/admin/blog/${result.data.id}/edit`);
    router.refresh();
  };

  const previewTitle = seoTitle || (title ? `${title} | Cherith GeoSystems` : "Post title");
  const previewDescription = metaDescription || excerpt || "A summary is generated from the article when you leave this blank.";

  return (
    <form ref={formRef} onSubmit={handleSubmit(onSubmit)} noValidate>
      {backup && (
        <div className="mb-6 flex flex-col gap-3 rounded-control border border-amber-200 bg-amber-50 px-4 py-3 text-body text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2">
            <History className="h-4 w-4 flex-shrink-0" />
            You have unsaved changes from {formatDistanceToNow(new Date(backup.savedAt), { addSuffix: true })} on this device.
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                reset(backup.values, { keepDefaultValues: true });
                setBackup(null);
                toast("success", "Restored your unsaved changes. Save to keep them.");
              }}
            >
              Restore
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                try {
                  localStorage.removeItem(draftKey);
                } catch {
                  /* ignore */
                }
                setBackup(null);
              }}
            >
              Discard
            </Button>
          </div>
        </div>
      )}

      {formError && (
        <div className="mb-6">
          <ErrorNotice title="Couldn't save the post">{formError}</ErrorNotice>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Article">
            <div className="space-y-4">
              <Field label="Title" htmlFor="title" required error={errors.title?.message} hint="Say what the reader will learn. “How to…” and questions work well.">
                <Input
                  id="title"
                  placeholder="e.g. How to verify land boundaries in Kenya before you buy"
                  aria-invalid={!!errors.title}
                  className="h-11 text-base"
                  {...register("title", {
                    onChange: (e) => {
                      if (!slugEdited) setValue("slug", slugify(e.target.value), { shouldDirty: true });
                    },
                  })}
                />
              </Field>
              <Field
                label="Web address"
                htmlFor="slug"
                required
                error={errors.slug?.message}
                hint={
                  <>
                    cherith.co.ke/blogs/<span className="font-medium text-gray-700">{slug || "your-post"}</span>
                    {post && liveStatus === "published" && " · Changing this breaks links people have already shared."}
                  </>
                }
              >
                <Input id="slug" aria-invalid={!!errors.slug} {...register("slug", { onChange: () => setSlugEdited(true) })} />
              </Field>
              <Controller
                control={control}
                name="content"
                render={({ field, fieldState }) => (
                  <Field label="Content" required error={fieldState.error?.message}>
                    <ArticleEditor
                      value={field.value}
                      onChange={field.onChange}
                      folder="blog"
                      placeholder="Start writing… Use ## for section headings. Drag images in, or use “Add image, video or file”."
                      invalid={!!fieldState.error}
                    />
                  </Field>
                )}
              />
            </div>
          </Card>

          <Card title="Search and sharing" description="Optional. Anything left blank is filled in from the article.">
            <div className="space-y-4">
              <div className="rounded-control border border-gray-200 bg-white p-4" aria-label="Google result preview">
                <p className="truncate text-caption text-gray-500">cherith.co.ke › blogs › {slug || "your-post"}</p>
                <p className="mt-0.5 line-clamp-1 text-lg text-[#1a0dab]">{previewTitle}</p>
                <p className="mt-0.5 line-clamp-2 text-body text-gray-600">{previewDescription}</p>
              </div>
              <Field
                label="Summary"
                htmlFor="excerpt"
                error={errors.excerpt?.message}
                hint={
                  <span className="flex justify-between gap-2">
                    <span>Shown on the blog list, the home page and when shared.</span>
                    <CharCount value={excerpt} recommended={200} note="may be cut off on cards" />
                  </span>
                }
              >
                <Textarea id="excerpt" rows={2} {...register("excerpt")} />
              </Field>
              <Field
                label="Search title"
                htmlFor="seo_title"
                error={errors.seo_title?.message}
                hint={
                  <span className="flex justify-between gap-2">
                    <span>Defaults to “Post title | Cherith GeoSystems”.</span>
                    <CharCount value={seoTitle} recommended={60} note="Google may shorten it" />
                  </span>
                }
              >
                <Input id="seo_title" {...register("seo_title")} />
              </Field>
              <Field
                label="Search description"
                htmlFor="meta_description"
                error={errors.meta_description?.message}
                hint={
                  <span className="flex justify-between gap-2">
                    <span>One or two sentences that make someone want to click.</span>
                    <CharCount value={metaDescription} recommended={160} note="Google may shorten it" />
                  </span>
                }
              >
                <Textarea id="meta_description" rows={2} {...register("meta_description")} />
              </Field>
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

          <Card title="Before you publish">
            <ul className="space-y-2">
              {checklist.map((item) => (
                <li key={item.label} className="flex items-start gap-2 text-body">
                  {item.done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" aria-label="Done" />
                  ) : (
                    <Circle className={cn("mt-0.5 h-4 w-4 flex-shrink-0", item.important ? "text-amber-500" : "text-gray-300")} aria-label="Not done" />
                  )}
                  <span className={item.done ? "text-gray-500" : "text-gray-800"}>
                    {item.label}
                    {!item.done && item.hint && <span className="block text-caption text-amber-700">{item.hint}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Cover image" description="Shown at the top of the post and when it's shared. Landscape, at least 1600 px wide.">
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
              <Field label="Tags" htmlFor="tags" hint="Separate with commas, e.g. land buying, title deed">
                <Input id="tags" {...register("tags")} />
              </Field>
            </div>
          </Card>

          {aside}
        </div>
      </div>

      <FormFooter isSubmitting={isSubmitting} isDirty={isDirty} savedAt={savedAt} submitLabel={submitLabel} cancelHref="/admin/blog" />
      <p className="mt-2 text-right text-caption text-gray-400">Tip: press Ctrl+S (⌘S on Mac) to save.</p>
    </form>
  );
}
