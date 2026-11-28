"use server";

import { revalidatePath } from "next/cache";
import { getAdmin, NOT_AUTHORISED } from "@/lib/auth/require-admin";
import { blogSchema, toFieldErrors, type ActionResult, type BlogInput } from "@/lib/admin/schemas";

function calculateReadingTime(text: string): string {
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(wordCount / 200))} min read`;
}

function plainSummary(markdown: string, max = 155): string {
  const plain = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links -> text
    .replace(/<[^>]*>/g, "")
    .replace(/[#>*_`~-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > max ? `${plain.slice(0, max).trim()}…` : plain;
}

export async function saveBlogPost(
  id: string | null,
  input: BlogInput
): Promise<ActionResult<{ id: string; slug: string; savedAt: string; publishedAt: string | null }>> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const parsed = blogSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Some fields need attention.", fieldErrors: toFieldErrors(parsed.error) };
  }
  const v = parsed.data;
  const { supabase } = admin;
  const nowIso = new Date().toISOString();

  const { data: clash } = await supabase.from("blog_posts").select("id").eq("slug", v.slug).maybeSingle();
  if (clash && clash.id !== id) {
    return { ok: false, error: "Another post already uses this URL slug.", fieldErrors: { slug: "Already in use" } };
  }

  // Keep the original publish date when a live post is edited and saved again.
  let existingPublishedAt: string | null = null;
  let previousSlug: string | null = null;
  if (id) {
    const { data: existing } = await supabase.from("blog_posts").select("slug, published, published_at").eq("id", id).single();
    previousSlug = existing?.slug ?? null;
    if (existing?.published && existing.published_at && existing.published_at <= nowIso) {
      existingPublishedAt = existing.published_at;
    }
  }

  // A scheduled post is stored as published with a future published_at; the
  // public site only lists posts whose published_at has passed.
  let published: boolean;
  let published_at: string | null;
  let scheduled_for: string | null = null;
  if (v.status === "scheduled") {
    published = true;
    published_at = new Date(v.scheduled_for).toISOString();
    scheduled_for = published_at;
  } else if (v.status === "published") {
    published = true;
    published_at = existingPublishedAt ?? nowIso;
  } else {
    published = false;
    published_at = existingPublishedAt;
  }

  const excerpt = v.excerpt || plainSummary(v.content, 200);

  const row = {
    title: v.title,
    slug: v.slug,
    content: v.content,
    excerpt,
    cover_image_url: v.cover_image_url || null,
    category: v.category,
    author: v.author,
    tags: v.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    featured: v.featured,
    seo_title: v.seo_title || null,
    meta_description: v.meta_description || plainSummary(v.content),
    reading_time: calculateReadingTime(v.content),
    published,
    published_at,
    scheduled_for,
    updated_at: nowIso,
  };

  let savedId = id;
  if (id) {
    const { error } = await supabase.from("blog_posts").update(row).eq("id", id);
    if (error) {
      console.error("Error updating blog post:", error);
      return { ok: false, error: error.message };
    }
  } else {
    const { data, error } = await supabase.from("blog_posts").insert([row]).select("id").single();
    if (error || !data) {
      console.error("Error creating blog post:", error);
      return { ok: false, error: error?.message ?? "Couldn't create the post." };
    }
    savedId = data.id;
  }

  revalidatePath("/admin/blog");
  revalidatePath("/blogs");
  revalidatePath(`/blogs/${v.slug}`);
  if (previousSlug && previousSlug !== v.slug) revalidatePath(`/blogs/${previousSlug}`);

  return { ok: true, data: { id: savedId!, slug: v.slug, savedAt: nowIso, publishedAt: published_at } };
}

export async function deleteBlogPost(id: string): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const { error } = await admin.supabase.from("blog_posts").delete().eq("id", id);
  if (error) {
    console.error("Error deleting blog post:", error);
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/blog");
  revalidatePath("/blogs");
  return { ok: true, data: undefined };
}
