import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { format } from "date-fns";
import { Eye } from "lucide-react";
import { getAdmin } from "@/lib/auth/require-admin";
import { toBlogPost, type SupabaseBlogPost } from "@/lib/api/blogs";
import { getPostStatus } from "@/app/admin/blog/status";
import { BlogReadingUI } from "@/components/sections/blogs/blog-reading-ui";

export const metadata = { title: "Preview", robots: { index: false, follow: false } };

/**
 * Full-page preview of any post (draft, scheduled or live), exactly as readers
 * will see it. Admins only; previews are not counted as views.
 */
export default async function BlogPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdmin();
  if (!admin) redirect("/auth/login");

  const { id } = await params;
  const { data, error } = await admin.supabase.from("blog_posts").select("*").eq("id", id).single<SupabaseBlogPost>();
  if (error || !data) notFound();

  const status = getPostStatus({ published: data.published, published_at: data.published_at });
  const post = toBlogPost(data);

  return (
    <>
      <div className="sticky top-0 z-[60] flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-amber-400 px-4 py-2 text-center text-sm font-medium text-amber-950">
        <span className="inline-flex items-center gap-1.5">
          <Eye className="h-4 w-4" />
          Preview.{" "}
          {status === "draft"
            ? "This draft isn't on the website."
            : status === "scheduled"
              ? `Scheduled: goes live ${format(new Date(data.published_at), "EEE d MMM yyyy, HH:mm")}.`
              : "This post is live."}{" "}
          Showing the last saved version.
        </span>
        <Link href={`/admin/blog/${data.id}/edit`} className="underline underline-offset-2 hover:no-underline">
          Back to editor
        </Link>
      </div>
      <main className="flex flex-col min-h-screen bg-white">
        <BlogReadingUI blog={post} preview />
      </main>
    </>
  );
}
