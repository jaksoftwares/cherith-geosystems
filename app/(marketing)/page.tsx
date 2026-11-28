import { Metadata } from "next";
import { Hero } from "@/components/sections/hero";

export const metadata: Metadata = {
  title: "Land Surveyors & Geospatial Services in Kenya | Cherith GeoSystems",
  description: "Professional land surveying, cadastral surveys, boundary verification and subdivision services across Nairobi and Kenya. Request a survey consultation from Cherith GeoSystems.",
};

import { Partners } from "@/components/sections/partners";
import { AboutSnapshot } from "@/components/sections/about-snapshot";
import { Services } from "@/components/sections/services";
import { Features } from "@/components/sections/features";
import { Projects } from "@/components/sections/projects";
import { Testimonials } from "@/components/sections/testimonials";
import { LatestUpdates } from "@/components/sections/latest-updates";
import { CTA } from "@/components/sections/cta";
import { getPartners, getSiteSettings, getTestimonials } from "@/lib/api/site-content";
import { getBlogs } from "@/lib/api/blogs";

// Refresh every 5 minutes so newly live (including scheduled) posts and admin edits show up.
export const revalidate = 300;

export default async function Home() {
  const [settings, partners, testimonials, posts] = await Promise.all([getSiteSettings(), getPartners(), getTestimonials(), getBlogs()]);
  return (
    <div className="flex flex-col w-full bg-zinc-50 font-sans">
      <Hero stats={{ experienceYears: settings.experience_years, counties: settings.counties_covered, projects: settings.projects_completed }} />
      <AboutSnapshot />
      <Services />
      <Features />
      <Projects />
      <Testimonials items={testimonials} />
      <LatestUpdates posts={posts} />
      <Partners items={partners} />
      <CTA />
    </div>
  );
}
