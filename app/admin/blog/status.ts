export type PostStatus = "published" | "scheduled" | "draft";

/**
 * A post is "scheduled" when it is marked published but its published_at is in
 * the future. The public site only lists posts with published_at <= now, so a
 * scheduled post goes live by itself at that time, with no cron job needed.
 */
export function getPostStatus(post: { published: boolean | null; published_at: string | null }): PostStatus {
  if (!post.published) return "draft";
  if (post.published_at && new Date(post.published_at).getTime() > Date.now()) return "scheduled";
  return "published";
}
