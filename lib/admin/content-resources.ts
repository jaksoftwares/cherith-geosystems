/**
 * Simple list content managed from the admin (team, partners, testimonials,
 * regional reach, assets). One definition per resource drives the admin table,
 * the edit form and the server-side validation.
 *
 * Plain data plus zod schemas only, so it is safe to import on client and server.
 */
import { z } from "zod";
import type { UploadFolder } from "@/lib/admin/upload-config";

export type FieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "image" | "tags" | "select" | "rating";
  required?: boolean;
  hint?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  folder?: UploadFolder;
};

export type ColumnDef = {
  key: string;
  label: string;
  kind?: "image" | "text" | "tags" | "rating" | "badge";
  /** Secondary line shown under the main value. */
  subKey?: string;
};

export type ResourceDef = {
  key: ResourceKey;
  table: string;
  singular: string;
  plural: string;
  description: string;
  /** Rows have a `position` column and can be reordered. */
  orderable: boolean;
  fields: FieldDef[];
  columns: ColumnDef[];
  schema: z.ZodType<Record<string, unknown>, Record<string, unknown>>;
  /** Public pages that show this content and must be refreshed after a change. */
  revalidate: string[];
};

const optionalText = (max = 200) => z.string().trim().max(max).default("");
// A hosted URL, a path to an image in /public (e.g. /images/team.png), or empty.
const optionalImage = z
  .string()
  .trim()
  .default("")
  .refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//.test(v), "Upload an image");
/** "a, b, c" in the form becomes ["a", "b", "c"] in the database. */
// Accepts an array too, because the server re-parses values the form already transformed.
const tagList = z
  .union([z.string(), z.array(z.string())])
  .default("")
  .transform((v) =>
    (Array.isArray(v) ? v : v.split(","))
      .map((t) => t.trim())
      .filter(Boolean)
  );

export const RESOURCE_KEYS = ["leadership", "partners", "testimonials", "regional", "assets"] as const;
export type ResourceKey = (typeof RESOURCE_KEYS)[number];

export const RESOURCES: Record<ResourceKey, ResourceDef> = {
  leadership: {
    key: "leadership",
    table: "leadership",
    singular: "team member",
    plural: "Leadership team",
    description: "Shown in the Leadership section of the About page.",
    orderable: true,
    fields: [
      { name: "name", label: "Full name", type: "text", required: true },
      { name: "role", label: "Role", type: "text", placeholder: "e.g. Director" },
      { name: "qualifications", label: "Qualifications", type: "tags", hint: "Separate with commas, e.g. BSc (Surveying), MSc (GIS)" },
      { name: "memberships", label: "Professional memberships", type: "text", placeholder: "e.g. Full Member, ISK" },
      { name: "image_url", label: "Photo", type: "image", folder: "team", hint: "Square portrait works best." },
    ],
    columns: [
      { key: "image_url", label: "", kind: "image" },
      { key: "name", label: "Name", subKey: "role" },
      { key: "qualifications", label: "Qualifications", kind: "tags" },
    ],
    schema: z.object({
      name: z.string().trim().min(2, "Add a name").max(120),
      role: optionalText(120),
      qualifications: tagList,
      memberships: optionalText(200),
      image_url: optionalImage,
    }),
    revalidate: ["/about"],
  },

  partners: {
    key: "partners",
    table: "partners",
    singular: "partner",
    plural: "Partners",
    description: "Shown in the \"Trusted by\" strip on the home page.",
    orderable: true,
    fields: [
      { name: "name", label: "Organisation", type: "text", required: true, placeholder: "e.g. Kenya Airports Authority" },
      { name: "subtitle", label: "What we did together", type: "text", placeholder: "e.g. Infrastructure mapping" },
      { name: "logo_url", label: "Logo", type: "image", folder: "partners", hint: "Optional. Transparent PNG preferred." },
    ],
    columns: [
      { key: "logo_url", label: "", kind: "image" },
      { key: "name", label: "Organisation", subKey: "subtitle" },
    ],
    schema: z.object({
      name: z.string().trim().min(2, "Add the organisation's name").max(120),
      subtitle: optionalText(120),
      logo_url: optionalImage,
    }),
    revalidate: ["/"],
  },

  testimonials: {
    key: "testimonials",
    table: "testimonials",
    singular: "testimonial",
    plural: "Testimonials",
    description: "Client quotes shown on the home page.",
    orderable: true,
    fields: [
      { name: "content", label: "Quote", type: "textarea", required: true },
      { name: "name", label: "Client name", type: "text", required: true },
      { name: "role", label: "Role and company", type: "text", placeholder: "e.g. Project Manager, BuildRight Construction" },
      { name: "rating", label: "Rating", type: "rating" },
      { name: "avatar_url", label: "Photo", type: "image", folder: "testimonials", hint: "Optional." },
    ],
    columns: [
      { key: "avatar_url", label: "", kind: "image" },
      { key: "name", label: "Client", subKey: "role" },
      { key: "content", label: "Quote" },
      { key: "rating", label: "Rating", kind: "rating" },
    ],
    schema: z.object({
      content: z.string().trim().min(10, "Add the quote (at least 10 characters)").max(800),
      name: z.string().trim().min(2, "Add the client's name").max(120),
      role: optionalText(160),
      rating: z.coerce.number().int().min(1).max(5).default(5),
      avatar_url: optionalImage,
    }),
    revalidate: ["/"],
  },

  regional: {
    key: "regional",
    table: "regional_experience",
    singular: "country",
    plural: "Regional reach",
    description: "Countries and work shown on the Experience page.",
    orderable: true,
    fields: [
      { name: "country", label: "Country", type: "text", required: true },
      { name: "projects_count", label: "Headline", type: "text", placeholder: "e.g. 12 projects, or Technical consultancy" },
      { name: "details", label: "Description", type: "textarea" },
      { name: "expertise", label: "Expertise", type: "tags", hint: "Separate with commas, e.g. GIS, Cadastral surveys" },
    ],
    columns: [
      { key: "country", label: "Country", subKey: "projects_count" },
      { key: "expertise", label: "Expertise", kind: "tags" },
    ],
    schema: z.object({
      country: z.string().trim().min(2, "Add a country").max(80),
      projects_count: optionalText(120),
      details: optionalText(600),
      expertise: tagList,
    }),
    revalidate: ["/experience"],
  },

  assets: {
    key: "assets",
    table: "assets_inventory",
    singular: "asset",
    plural: "Assets inventory",
    description: "Internal list of survey equipment and software. Not shown on the website.",
    orderable: false,
    fields: [
      { name: "name", label: "Name", type: "text", required: true, placeholder: "e.g. Leica GS18 GNSS receiver" },
      {
        name: "type",
        label: "Type",
        type: "select",
        required: true,
        options: [
          { value: "equipment", label: "Equipment" },
          { value: "software", label: "Software" },
        ],
      },
      { name: "description", label: "Notes", type: "textarea" },
    ],
    columns: [
      { key: "name", label: "Name" },
      { key: "type", label: "Type", kind: "badge" },
      { key: "description", label: "Notes" },
    ],
    schema: z.object({
      name: z.string().trim().min(2, "Add a name").max(160),
      type: z.enum(["equipment", "software"], { message: "Pick a type" }),
      description: optionalText(600),
    }),
    revalidate: [],
  },
};

/** Turns a database row into form values (arrays become comma lists). */
export function rowToFormValues(def: ResourceDef, row?: Record<string, unknown>): Record<string, string | number> {
  const values: Record<string, string | number> = {};
  for (const f of def.fields) {
    const v = row?.[f.name];
    if (f.type === "tags") values[f.name] = Array.isArray(v) ? v.join(", ") : "";
    else if (f.type === "rating") values[f.name] = typeof v === "number" ? v : 5;
    else if (f.type === "select") values[f.name] = typeof v === "string" ? v : (f.options?.[0]?.value ?? "");
    else values[f.name] = typeof v === "string" ? v : "";
  }
  return values;
}
