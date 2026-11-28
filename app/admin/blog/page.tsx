import { createClient } from "@/lib/supabase/server";
import { AdminSectionHeader, AdminBadge } from "@/components/admin/ui";
import { DeleteButton } from "@/components/admin/delete-button";
import { deleteBlogPost } from "@/app/admin/blog/actions";
import { getPostStatus } from "@/app/admin/blog/status";
import { Plus, Search, Edit, Eye, FileText, Calendar, User, ExternalLink, Star } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { optimizeImage } from "@/lib/utils";

type StatusFilter = "published" | "draft" | "scheduled";

const FILTERS: { value?: StatusFilter; label: string }[] = [
  { label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
  { value: "scheduled", label: "Scheduled" },
];

function filterHref(status: StatusFilter | undefined, q: string) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  const qs = params.toString();
  return qs ? `/admin/blog?${qs}` : "/admin/blog";
}

export default async function BlogAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status, q: rawQ } = await searchParams;
  const filterStatus = (["published", "draft", "scheduled"] as const).find((s) => s === status);
  const q = (rawQ ?? "").trim();
  const now = new Date().toISOString();

  const supabase = await createClient();

  let query = supabase.from("blog_posts").select("*").order("created_at", { ascending: false });

  // A scheduled post is stored as published with a future published_at,
  // so the public site shows it automatically once that time passes.
  if (filterStatus === "published") query = query.eq("published", true).lte("published_at", now);
  if (filterStatus === "draft") query = query.eq("published", false);
  if (filterStatus === "scheduled") query = query.eq("published", true).gt("published_at", now);
  if (q) query = query.ilike("title", `%${q.replace(/[%_]/g, "\\$&")}%`);

  const [{ data: posts, error }, { data: allPosts }] = await Promise.all([
    query,
    supabase.from("blog_posts").select("published, published_at, featured"),
  ]);

  if (error) {
    console.error("Error fetching blogs:", error);
  }

  const totals = {
    total: allPosts?.length ?? 0,
    published: allPosts?.filter((p) => getPostStatus(p) === "published").length ?? 0,
    featured: allPosts?.filter((p) => p.featured).length ?? 0,
  };

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        title="Blog Management"
        description="Create, edit and manage your company news and industry insights."
        actions={
          <Link
            href="/admin/blog/new"
            className="px-6 py-2.5 bg-brand-red text-white rounded-xl font-bold text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-brand-red/20 hover:bg-red-700 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            New Post
          </Link>
        }
      />

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Total Posts", value: totals.total, icon: FileText, tone: "bg-brand-blue/10 text-brand-blue" },
          { label: "Published", value: totals.published, icon: Eye, tone: "bg-emerald-50 text-emerald-600" },
          { label: "Featured", value: totals.featured, icon: Star, tone: "bg-brand-red/10 text-brand-red" },
        ].map((stat) => (
          <div key={stat.label} className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-5">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${stat.tone}`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{stat.label}</p>
              <p className="text-2xl font-bold text-brand-blue">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Blog List Table */}
      <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-gray-50 flex flex-col md:flex-row gap-4 items-center justify-between">
          <form action="/admin/blog" method="get" className="relative group max-w-sm w-full">
            {filterStatus && <input type="hidden" name="status" value={filterStatus} />}
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-brand-red transition-colors" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search posts by title…"
              className="w-full pl-12 pr-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-xs font-medium text-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-red/10 focus:border-brand-red transition-all"
            />
          </form>
          <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-xl">
            {FILTERS.map((f) => (
              <Link
                key={f.label}
                href={filterHref(f.value, q)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  filterStatus === f.value ? "bg-white shadow-sm text-brand-blue" : "text-gray-500 hover:text-brand-blue"
                }`}
              >
                {f.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-8 py-4 text-[9px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">Article</th>
                <th className="px-8 py-4 text-[9px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">Author & Category</th>
                <th className="px-8 py-4 text-[9px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">Date</th>
                <th className="px-8 py-4 text-[9px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">Status</th>
                <th className="px-8 py-4 text-[9px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {error ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center text-red-600 font-medium">
                    Couldn&apos;t load posts: {error.message}
                  </td>
                </tr>
              ) : !posts || posts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center text-gray-400 font-medium">
                    {q || filterStatus ? "No posts match this filter." : "No blog posts yet. Create your first post to get started."}
                  </td>
                </tr>
              ) : (
                posts.map((post) => {
                  const postStatus = getPostStatus(post);
                  const dateLabel =
                    postStatus === "scheduled"
                      ? `Goes live ${format(new Date(post.published_at), "MMM d, yyyy HH:mm")}`
                      : format(new Date(post.published_at || post.created_at), "MMM d, yyyy");

                  return (
                    <tr key={post.id} className="hover:bg-gray-50/30 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          {post.cover_image_url && (
                            <div className="relative w-16 h-10 rounded-lg overflow-hidden flex-shrink-0 border border-gray-100">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={optimizeImage(post.cover_image_url, 100)}
                                alt={post.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="flex flex-col gap-0.5">
                            <Link href={`/admin/blog/${post.id}/edit`} className="font-bold text-brand-blue line-clamp-1 hover:underline">
                              {post.title}
                            </Link>
                            <span className="text-[10px] text-gray-400 flex items-center gap-1">
                              <ExternalLink className="w-3 h-3" />/{post.slug}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-2 text-[11px] font-bold text-gray-700">
                            <User className="w-3 h-3 text-brand-red" />
                            {post.author || "Cherith Team"}
                          </div>
                          <div className="text-[10px] text-brand-blue bg-blue-50 w-fit px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">
                            {post.category}
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-2 text-[11px] font-medium text-gray-500">
                          <Calendar className="w-3.5 h-3.5" />
                          {dateLabel}
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex flex-col gap-2">
                          <AdminBadge variant={postStatus === "published" ? "green" : postStatus === "scheduled" ? "purple" : "gray"}>
                            {postStatus === "published" ? "Published" : postStatus === "scheduled" ? "Scheduled" : "Draft"}
                          </AdminBadge>
                          {post.featured && (
                            <span className="text-[10px] font-bold text-brand-red flex items-center gap-1">
                              <Star className="w-3 h-3" /> Featured
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {postStatus === "published" && (
                            <Link
                              href={`/blogs/${post.slug}`}
                              target="_blank"
                              title="View on site"
                              className="p-2 rounded-lg text-gray-400 hover:bg-gray-50 hover:text-brand-blue transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                          )}
                          <Link
                            href={`/admin/blog/${post.id}/edit`}
                            title="Edit"
                            className="p-2 rounded-lg text-gray-400 hover:bg-gray-50 hover:text-brand-blue transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                          <DeleteButton action={deleteBlogPost.bind(null, post.id)} itemName={post.title} />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
