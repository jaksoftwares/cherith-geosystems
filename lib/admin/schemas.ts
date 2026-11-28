/**
 * Validation schemas for admin content. Each schema is used twice: by the form
 * (react-hook-form + zodResolver) and again by its server action, so the server
 * never trusts what the browser sends.
 */
import { z } from "zod";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

const slugField = z
  .string()
  .trim()
  .min(1, "Add a URL slug")
  .max(120, "Keep the slug under 120 characters")
  .regex(slugPattern, "Use lowercase letters, numbers and single hyphens only");

const imageUrl = z.string().trim().url("Upload an image");

/* ─────────────────────────────── Services ─────────────────────────────── */

export const serviceSchema = z.object({
  title: z.string().trim().min(2, "Add a title").max(120),
  slug: slugField,
  category_id: z.string().min(1, "Pick a category"),
  short_description: z.string().trim().min(10, "Add a short description (at least 10 characters)").max(300, "Keep it under 300 characters"),
  content: z.string().default(""),
  image_url: imageUrl,
  position: z.number({ message: "Enter a number" }).int("Use a whole number").min(0, "Use 0 or more"),
  sub_services: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Name this sub-service"),
        image: imageUrl,
      })
    )
    .default([]),
});

export type ServiceInput = z.input<typeof serviceSchema>;
export type ServiceValues = z.output<typeof serviceSchema>;

/* ─────────────────────────────── Projects ─────────────────────────────── */

export const PROJECT_CATEGORIES = ["Infrastructure", "GIS", "Remote Sensing", "Engineering", "Cadastral", "GPR"] as const;

export const projectSchema = z.object({
  title: z.string().trim().min(2, "Add a title").max(160),
  slug: slugField,
  category: z.string().min(1, "Pick a category"),
  year: z
    .string()
    .trim()
    .regex(/^(19|20)\d{2}$/, "Use a four-digit year, e.g. 2024"),
  client: z.string().trim().max(160).default(""),
  location: z.string().trim().max(160).default(""),
  featured: z.boolean().default(false),
  description: z.string().trim().min(10, "Add a short description (at least 10 characters)").max(400, "Keep it under 400 characters"),
  full_description: z.string().default(""),
  image_url: imageUrl,
  image_public_id: z.string().nullable().default(null),
  gallery: z.array(z.object({ url: z.string().url(), public_id: z.string().optional() })).default([]),
  technical_specs: z
    .array(
      z.object({
        label: z.string().trim().min(1, "Add a label"),
        value: z.string().trim().min(1, "Add a value"),
      })
    )
    .default([]),
});

export type ProjectInput = z.input<typeof projectSchema>;
export type ProjectValues = z.output<typeof projectSchema>;

/* ───────────────────────────────── Blog ───────────────────────────────── */

export const BLOG_CATEGORIES = [
  { value: "Land Buyer's Guide", label: "Land buyer's guide" },
  { value: "News", label: "General news" },
  { value: "Geospatial", label: "Geospatial intelligence" },
  { value: "Surveying", label: "Technical surveying" },
  { value: "Drone", label: "Drone analytics" },
  { value: "Case Study", label: "Case study" },
] as const;

export const blogSchema = z
  .object({
    title: z.string().trim().min(2, "Add a title").max(160),
    slug: slugField,
    content: z.string().trim().min(1, "Write the article before saving"),
    // Lengths below are guidance only (shown as counters in the editor); the caps just stop accidental pastes.
    excerpt: z.string().trim().max(1000, "That's very long for a summary. Trim it to a few sentences.").default(""),
    cover_image_url: z.string().trim().url().or(z.literal("")).default(""),
    category: z.string().min(1, "Pick a category"),
    author: z.string().trim().min(1, "Add an author").max(80),
    tags: z.string().default(""),
    featured: z.boolean().default(false),
    seo_title: z.string().trim().max(300, "That's very long for a title. Trim it to one line.").default(""),
    meta_description: z.string().trim().max(600, "That's very long for a description. Trim it to two sentences.").default(""),
    status: z.enum(["draft", "published", "scheduled"]),
    /** ISO date string; required when status is "scheduled". */
    scheduled_for: z.string().default(""),
  })
  .superRefine((v, ctx) => {
    if (v.status !== "scheduled") return;
    const when = v.scheduled_for ? new Date(v.scheduled_for) : null;
    if (!when || isNaN(when.getTime())) {
      ctx.addIssue({ code: "custom", path: ["scheduled_for"], message: "Pick a date and time" });
    } else if (when.getTime() <= Date.now()) {
      ctx.addIssue({ code: "custom", path: ["scheduled_for"], message: "Pick a time in the future, or choose Published" });
    }
  });

export type BlogInput = z.input<typeof blogSchema>;
export type BlogValues = z.output<typeof blogSchema>;

/* ─────────────────────────────── Results ─────────────────────────────── */

/** Every admin server action returns this shape. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T; error?: undefined }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Flattens zod issues into { "field.path": "message" } for the form. */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}
