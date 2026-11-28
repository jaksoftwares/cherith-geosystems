import { createClient } from "@/lib/supabase/server";
import { Badge, ButtonLink, Card, EmptyState, ErrorNotice, Input, PageHeader, Table, Td, Th, iconButtonClass } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { getPostTotals } from "@/lib/admin/blog-stats";
import { DeleteButton } from "@/components/admin/delete-button";
import { deleteBlogPost } from "@/app/admin/blog/actions";
import { getPostStatus } from "@/app/admin/blog/status";
import { Plus, Search, Edit, Eye, FileText, Star } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { optimizeImage } from "@/lib/utils";

export const metadata = { title: "Blog | Cherith Admin" };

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
    supabase.from("blog_posts").select("published, published_at"),
  ]);

  if (error) {
    console.error("Error fetching blogs:", error);
  }

  const totals = await getPostTotals(supabase, (posts ?? []).map((p) => p.id as string));

  const counts: Record<string, number> = { all: allPosts?.length ?? 0, published: 0, draft: 0, scheduled: 0 };
  for (const p of allPosts ?? []) counts[getPostStatus(p)] += 1;

  return (
    <div>
      <PageHeader
        title="Blog"
        description="News and articles published on the website."
        actions={
          <ButtonLink href="/admin/blog/new">
            <Plus /> New post
          </ButtonLink>
        }
      />

      <Card bodyClassName="p-0">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 md:flex-row md:items-center md:justify-between">
          <nav aria-label="Filter by status" className="flex flex-wrap gap-1">
            {FILTERS.map((f) => {
              const active = filterStatus === f.value;
              return (
                <Link
                  key={f.label}
                  href={filterHref(f.value, q)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-control px-3 text-label transition-colors",
                    active ? "bg-brand-blue/10 text-brand-blue" : "text-gray-600 hover:bg-gray-100"
                  )}
                >
                  {f.label}
                  <span className="tabular-nums text-caption text-gray-400">{counts[f.value ?? "all"]}</span>
                </Link>
              );
            })}
          </nav>
          <form action="/admin/blog" method="get" className="relative w-full md:max-w-xs">
            {filterStatus && <input type="hidden" name="status" value={filterStatus} />}
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input type="search" name="q" defaultValue={q} placeholder="Search by title" className="pl-9" aria-label="Search posts" />
          </form>
        </div>

        {error ? (
          <div className="p-4">
            <ErrorNotice title="Couldn't load posts">{error.message}</ErrorNotice>
          </div>
        ) : !posts || posts.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={q || filterStatus ? "No posts match this filter" : "No posts yet"}
            description={q || filterStatus ? "Try another filter or clear the search." : "Write your first article to publish it on the blog."}
            action={!(q || filterStatus) && <ButtonLink href="/admin/blog/new"><Plus /> New post</ButtonLink>}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Post</Th>
                <Th>Category</Th>
                <Th>Author</Th>
                <Th>Date</Th>
                <Th>Status</Th>
                <Th align="right">Views</Th>
                <Th align="right">Shares</Th>
                <Th align="right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => {
                const postStatus = getPostStatus(post);
                const dateLabel =
                  postStatus === "scheduled"
                    ? `Goes live ${format(new Date(post.published_at), "d MMM yyyy, HH:mm")}`
                    : format(new Date(post.published_at || post.created_at), "d MMM yyyy");

                return (
                  <tr key={post.id} className="hover:bg-gray-50">
                    <Td>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-14 flex-shrink-0 overflow-hidden rounded-md bg-gray-100">
                          {post.cover_image_url && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={optimizeImage(post.cover_image_url, 120)} alt="" className="h-full w-full object-cover" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link href={`/admin/blog/${post.id}/edit`} className="line-clamp-1 font-medium text-gray-900 hover:text-brand-blue">
                            {post.title}
                          </Link>
                          <p className="flex items-center gap-2 text-caption text-gray-500">
                            <span className="truncate">/blogs/{post.slug}</span>
                            {post.featured && (
                              <span className="inline-flex flex-shrink-0 items-center gap-1 text-amber-700">
                                <Star className="h-3 w-3 fill-current" /> Featured
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td>{post.category || "—"}</Td>
                    <Td>{post.author || "Cherith Team"}</Td>
                    <Td className="whitespace-nowrap text-gray-500">{dateLabel}</Td>
                    <Td>
                      <Badge variant={postStatus === "published" ? "green" : postStatus === "scheduled" ? "purple" : "gray"}>
                        {postStatus === "published" ? "Published" : postStatus === "scheduled" ? "Scheduled" : "Draft"}
                      </Badge>
                    </Td>
                    <Td align="right" className="tabular-nums">
                      {postStatus === "published" ? (
                        <span title={`${totals.get(post.id)?.views_7d ?? 0} in the last 7 days`}>{(totals.get(post.id)?.views ?? 0).toLocaleString()}</span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </Td>
                    <Td align="right" className="tabular-nums">
                      {postStatus === "published" ? (totals.get(post.id)?.shares ?? 0).toLocaleString() : <span className="text-gray-400">—</span>}
                    </Td>
                    <Td align="right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={postStatus === "published" ? `/blogs/${post.slug}` : `/blogs/preview/${post.id}`}
                          target="_blank"
                          className={iconButtonClass()}
                          aria-label={postStatus === "published" ? `View ${post.title} on site` : `Preview ${post.title}`}
                          title={postStatus === "published" ? "View on site" : "Preview"}
                        >
                          <Eye />
                        </Link>
                        <Link href={`/admin/blog/${post.id}/edit`} className={iconButtonClass()} aria-label={`Edit ${post.title}`} title="Edit">
                          <Edit />
                        </Link>
                        <DeleteButton action={deleteBlogPost.bind(null, post.id)} itemName={post.title} className={iconButtonClass("danger")} />
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
