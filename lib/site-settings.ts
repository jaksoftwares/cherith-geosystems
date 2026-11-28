/**
 * Site-wide settings edited in Admin › Site settings and stored in the
 * `site_settings` table (one row per key, value as JSON).
 * Defaults match what the website showed before the settings were editable.
 */
import { z } from "zod";

export const siteSettingsSchema = z.object({
  company_name: z.string().trim().min(2, "Add the company name").max(80),
  company_full_name: z.string().trim().max(120),
  tagline: z.string().trim().max(120),

  address_line: z.string().trim().min(2, "Add the street address").max(160),
  address_area: z.string().trim().max(160),
  office_phone: z.string().trim().min(7, "Add a phone number").max(30),
  office_email: z.string().trim().email("Use a valid email address"),
  office_hours: z.string().trim().max(80),

  experience_years: z.number({ message: "Enter a number" }).int().min(0).max(200),
  counties_covered: z.number({ message: "Enter a number" }).int().min(0).max(100),
  projects_completed: z.number({ message: "Enter a number" }).int().min(0).max(100000),
});

export type SiteSettings = z.output<typeof siteSettingsSchema>;
export type SiteSettingKey = keyof SiteSettings;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  company_name: "Cherith GeoSystems",
  company_full_name: "Cherith Informatics & Mapping Ltd.",
  tagline: "Mapping Possibilities. Defining Precision.",

  address_line: "Olympic House, 1st Floor, Room 104",
  address_area: "P.O. Box 1968-00200, Nairobi, Kenya",
  office_phone: "+254 790 034 580",
  office_email: "info@cherith.co.ke",
  office_hours: "Mon–Sat, 8am to 5pm EAT",

  experience_years: 19,
  counties_covered: 47,
  projects_completed: 400,
};

export const SITE_SETTING_KEYS = Object.keys(DEFAULT_SITE_SETTINGS) as SiteSettingKey[];

/** Merges stored rows over the defaults, ignoring unknown keys and wrongly-typed values. */
export function mergeSettings(rows: { key: string; value: unknown }[] | null | undefined): SiteSettings {
  const merged: Record<string, unknown> = { ...DEFAULT_SITE_SETTINGS };
  for (const row of rows ?? []) {
    if (!(row.key in DEFAULT_SITE_SETTINGS)) continue;
    const fallback = DEFAULT_SITE_SETTINGS[row.key as SiteSettingKey];
    let value = row.value;
    if (typeof fallback === "number" && typeof value === "string") value = Number(value);
    if (typeof value === typeof fallback && !(typeof value === "number" && isNaN(value))) merged[row.key] = value;
  }
  return merged as SiteSettings;
}
