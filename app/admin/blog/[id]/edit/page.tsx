import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BlogForm, type BlogPostRow } from "@/components/admin/blog-form";
import { getPostStatus } from "@/app/admin/blog/status";
import { PageHeader, buttonClass } from "@/components/admin/ui";
import { ExternalLink } from "lucide-react";
import { getPostPerformance } from "@/lib/admin/blog-stats";
import { BlogPerformance } from "@/components/admin/blog-performance";

export const metadata = { title: "Edit post | Cherith Admin" };

export default async function EditBlogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: post, error } = await supabase.from("blog_posts").select("*").eq("id", id).single<BlogPostRow>();
  if (error || !post) notFound();

  const isLive = getPostStatus({ published: post.published ?? false, published_at: post.published_at }) === "published";
  const performance = await getPostPerformance(supabase, post.id);

  return (
    <div>
      <PageHeader
        title={post.title}
        back={{ href: "/admin/blog", label: "Blog" }}
        actions={
          isLive && (
            <Link href={`/blogs/${post.slug}`} target="_blank" className={buttonClass("secondary")}>
              <ExternalLink /> View on site
            </Link>
          )
        }
      />
      <BlogForm key={post.id} post={post} aside={<BlogPerformance data={performance} isLive={isLive} />} />
    </div>
  );
}
