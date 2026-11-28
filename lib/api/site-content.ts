/**
 * Public read helpers for content edited in the admin. Each returns `null`
 * (or the defaults) when the table is empty or unreachable, so the website
 * falls back to its built-in content instead of showing an empty section.
 */
import { cache } from "react";
import { supabase } from "@/lib/supabase";
import { mergeSettings, type SiteSettings } from "@/lib/site-settings";

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const { data, error } = await supabase.from("site_settings").select("key, value");
  if (error) console.error("Error loading site settings:", error.message);
  return mergeSettings(data);
});

async function loadOrdered<T>(table: string, columns: string): Promise<T[] | null> {
  const { data, error } = await supabase.from(table).select(columns).order("position", { ascending: true });
  if (error) {
    console.error(`Error loading ${table}:`, error.message);
    return null;
  }
  return data && data.length > 0 ? (data as T[]) : null;
}

export type PublicPartner = { name: string; subtitle: string };
export async function getPartners(): Promise<PublicPartner[] | null> {
  const rows = await loadOrdered<{ name: string; subtitle: string | null }>("partners", "name, subtitle");
  return rows?.map((r) => ({ name: r.name, subtitle: r.subtitle ?? "" })) ?? null;
}

export type PublicTestimonial = { name: string; role: string; content: string; avatar: string; rating: number };
export async function getTestimonials(): Promise<PublicTestimonial[] | null> {
  const rows = await loadOrdered<{ name: string; role: string | null; content: string; avatar_url: string | null; rating: number | null }>(
    "testimonials",
    "name, role, content, avatar_url, rating"
  );
  return (
    rows?.map((r) => ({
      name: r.name,
      role: r.role ?? "",
      content: r.content,
      avatar: r.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(r.name)}&background=263678&color=fff&size=256`,
      rating: r.rating ?? 5,
    })) ?? null
  );
}

export type PublicLeader = { name: string; role: string; qualifications: string[]; memberships: string; image: string };
export async function getLeadership(): Promise<PublicLeader[] | null> {
  const rows = await loadOrdered<{ name: string; role: string | null; qualifications: string[] | null; memberships: string | null; image_url: string | null }>(
    "leadership",
    "name, role, qualifications, memberships, image_url"
  );
  return (
    rows?.map((r) => ({
      name: r.name,
      role: r.role ?? "",
      qualifications: r.qualifications ?? [],
      memberships: r.memberships ?? "",
      image: r.image_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(r.name)}&background=263678&color=fff&size=512`,
    })) ?? null
  );
}

export type PublicRegion = { country: string; projects: string; details: string; expertise: string[] };
export async function getRegionalExperience(): Promise<PublicRegion[] | null> {
  const rows = await loadOrdered<{ country: string; projects_count: string | null; details: string | null; expertise: string[] | null }>(
    "regional_experience",
    "country, projects_count, details, expertise"
  );
  return (
    rows?.map((r) => ({
      country: r.country,
      projects: r.projects_count ?? "",
      details: r.details ?? "",
      expertise: r.expertise ?? [],
    })) ?? null
  );
}
