import type { AdminContext } from "@/lib/auth/require-admin";

type Supabase = AdminContext["supabase"];

export type PostTotals = { views: number; unique_readers: number; reads: number; shares: number; views_7d: number };

/** All-time totals per post id. Empty if the tracking migration hasn't run yet. */
export async function getPostTotals(supabase: Supabase, postIds?: string[]): Promise<Map<string, PostTotals>> {
  let query = supabase.from("blog_post_stats").select("post_id, views, unique_readers, reads, shares, views_7d");
  if (postIds?.length) query = query.in("post_id", postIds);
  const { data, error } = await query;
  const map = new Map<string, PostTotals>();
  if (error || !data) return map;
  for (const row of data) {
    map.set(row.post_id as string, {
      views: Number(row.views ?? 0),
      unique_readers: Number(row.unique_readers ?? 0),
      reads: Number(row.reads ?? 0),
      shares: Number(row.shares ?? 0),
      views_7d: Number(row.views_7d ?? 0),
    });
  }
  return map;
}

export type PostPerformance = {
  available: boolean;
  totals: PostTotals;
  daily: { date: string; views: number }[];
  sharesByChannel: { channel: string; count: number }[];
  topSources: { source: string; count: number }[];
};

const CHANNEL_LABELS: Record<string, string> = {
  whatsapp: "WhatsApp",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  x: "X",
  email: "Email",
  copy: "Copied link",
  native: "Phone share menu",
};

const SOURCE_LABELS: Record<string, string> = {
  direct: "Direct or app",
  internal: "From this website",
  link: "Copied link",
  whatsapp: "WhatsApp",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  x: "X",
  email: "Email",
  native: "Phone share",
};

export function channelLabel(c: string) {
  return CHANNEL_LABELS[c] ?? c;
}
export function sourceLabel(s: string) {
  return SOURCE_LABELS[s] ?? s;
}

/** Last 30 days of activity for one post, plus all-time totals. */
export async function getPostPerformance(supabase: Supabase, postId: string): Promise<PostPerformance> {
  const empty: PostPerformance = {
    available: false,
    totals: { views: 0, unique_readers: 0, reads: 0, shares: 0, views_7d: 0 },
    daily: [],
    sharesByChannel: [],
    topSources: [],
  };

  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 29);
  since.setUTCHours(0, 0, 0, 0);

  const [totalsMap, eventsRes] = await Promise.all([
    getPostTotals(supabase, [postId]),
    supabase
      .from("blog_post_events")
      .select("event, channel, source, created_at")
      .eq("post_id", postId)
      .gte("created_at", since.toISOString())
      .order("created_at", { ascending: true })
      .limit(10000),
  ]);
  if (eventsRes.error) return empty;

  const events = eventsRes.data ?? [];
  const days = new Map<string, number>();
  for (let i = 0; i < 30; i++) {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    days.set(d.toISOString().slice(0, 10), 0);
  }
  const channels = new Map<string, number>();
  const sources = new Map<string, number>();

  for (const e of events) {
    if (e.event === "view") {
      const day = String(e.created_at).slice(0, 10);
      days.set(day, (days.get(day) ?? 0) + 1);
      const src = (e.source as string | null) ?? "direct";
      sources.set(src, (sources.get(src) ?? 0) + 1);
    } else if (e.event === "share" && e.channel) {
      channels.set(e.channel as string, (channels.get(e.channel as string) ?? 0) + 1);
    }
  }

  const sortDesc = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]);

  return {
    available: true,
    totals: totalsMap.get(postId) ?? empty.totals,
    daily: [...days.entries()].map(([date, views]) => ({ date, views })),
    sharesByChannel: sortDesc(channels).map(([channel, count]) => ({ channel, count })),
    topSources: sortDesc(sources).slice(0, 6).map(([source, count]) => ({ source, count })),
  };
}
