/**
 * Site-wide settings edited in Admin › Site settings and stored in the
 * `site_settings` table (one row per key, value as JSON).
 * Defaults match what the website showed before the settings were editable.
 */
import { z } from "zod";

/** A full profile link, or empty to hide that network. */
const socialUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "Paste the full link, starting with https://");

export const siteSettingsSchema = z.object({
  company_name: z.string().trim().min(2, "Add the company name").max(80),
  company_full_name: z.string().trim().max(120),
  tagline: z.string().trim().max(120),

  address_line: z.string().trim().min(2, "Add the street address").max(160),
  address_area: z.string().trim().max(160),
  office_phone: z.string().trim().min(7, "Add a phone number").max(30),
  office_email: z.string().trim().email("Use a valid email address"),
  office_hours: z.string().trim().max(80),

  whatsapp_number: z
    .string()
    .trim()
    .max(30)
    .refine((v) => v === "" || v.replace(/\D/g, "").length >= 9, "Enter a phone number, e.g. 0111 256 669, or leave empty to hide the button"),
  whatsapp_message: z.string().trim().max(300),

  social_facebook: socialUrl,
  social_instagram: socialUrl,
  social_tiktok: socialUrl,
  social_linkedin: socialUrl,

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
  office_phone: "0111 256 669",
  office_email: "info@cherith.co.ke",
  office_hours: "Mon–Sat, 8am to 5pm EAT",

  whatsapp_number: "0111 256 669",
  whatsapp_message: "Hello Cherith GeoSystems, I'd like to ask about a survey.",

  social_facebook: "https://web.facebook.com/profile.php?id=61592824675970",
  social_instagram: "https://www.instagram.com/cherithinformatics/",
  social_tiktok: "https://www.tiktok.com/@cherith.informatics",
  social_linkedin: "https://www.linkedin.com/company/cherithgeomatics",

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

export type SocialNetwork = "facebook" | "instagram" | "tiktok" | "linkedin";

/** The social profiles that have a link, in display order. */
export function socialLinks(settings: SiteSettings): { network: SocialNetwork; label: string; url: string }[] {
  const all: { network: SocialNetwork; label: string; url: string }[] = [
    { network: "facebook", label: "Facebook", url: settings.social_facebook },
    { network: "instagram", label: "Instagram", url: settings.social_instagram },
    { network: "tiktok", label: "TikTok", url: settings.social_tiktok },
    { network: "linkedin", label: "LinkedIn", url: settings.social_linkedin },
  ];
  return all.filter((s) => s.url);
}

/** Turns a Kenyan number like "0111 256 669" into a tel: link, "tel:+254111256669". */
export function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("254")) return `tel:+${digits}`;
  if (digits.startsWith("0")) return `tel:+254${digits.slice(1)}`;
  return `tel:${digits}`;
}

/** wa.me chat link for a Kenyan number like "0111 256 669", with an optional pre-filled message. */
export function whatsappHref(phone: string, message?: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) digits = `254${digits.slice(1)}`;
  else if (digits.length === 9) digits = `254${digits}`;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
