import { format } from "date-fns";
import { Card } from "@/components/admin/ui";
import { channelLabel, sourceLabel, type PostPerformance } from "@/lib/admin/blog-stats";

/** Reader activity for one post: totals, a 30-day views strip, share channels and traffic sources. */
export function BlogPerformance({ data, isLive }: { data: PostPerformance; isLive: boolean }) {
  if (!data.available) {
    return (
      <Card title="Performance">
        <p className="text-caption text-gray-500">
          Reader tracking starts once the database migration <code>20261129000005_blog_post_events.sql</code> has been run.
        </p>
      </Card>
    );
  }

  const { totals } = data;
  const readRate = totals.views > 0 ? Math.round((totals.reads / totals.views) * 100) : 0;
  const max = Math.max(1, ...data.daily.map((d) => d.views));
  const last30 = data.daily.reduce((a, d) => a + d.views, 0);

  if (!isLive && totals.views === 0) {
    return (
      <Card title="Performance">
        <p className="text-caption text-gray-500">Views, reads and shares will show here once the post is live.</p>
      </Card>
    );
  }

  const stats = [
    { label: "Views", value: totals.views, hint: `${totals.views_7d} in the last 7 days` },
    { label: "Unique readers", value: totals.unique_readers },
    { label: "Read to the end", value: `${readRate}%`, hint: `${totals.reads} of ${totals.views} views` },
    { label: "Shares", value: totals.shares },
  ];

  return (
    <Card title="Performance" description="All-time totals. Repeat visits from the same browser within 30 minutes count once.">
      <dl className="grid grid-cols-2 gap-4">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-caption text-gray-500">{s.label}</dt>
            <dd className="font-cherith text-2xl font-semibold tabular-nums text-gray-900">{s.value}</dd>
            {s.hint && <dd className="text-caption text-gray-500">{s.hint}</dd>}
          </div>
        ))}
      </dl>

      <div className="mt-5 border-t border-gray-100 pt-4">
        <p className="text-label text-gray-900">Views, last 30 days</p>
        <p className="text-caption text-gray-500">{last30} views</p>
        <div className="mt-2 flex h-16 items-end gap-[2px]" role="img" aria-label={`Daily views over the last 30 days, ${last30} in total`}>
          {data.daily.map((d) => (
            <div
              key={d.date}
              title={`${format(new Date(d.date), "d MMM")}: ${d.views} ${d.views === 1 ? "view" : "views"}`}
              className="flex-1 rounded-t-sm bg-brand-blue/80"
              style={{ height: d.views ? `${Math.max(6, (d.views / max) * 100)}%` : "2px", opacity: d.views ? 1 : 0.25 }}
            />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-caption text-gray-400">
          <span>{data.daily[0] && format(new Date(data.daily[0].date), "d MMM")}</span>
          <span>Today</span>
        </div>
      </div>

      {(data.topSources.length > 0 || data.sharesByChannel.length > 0) && (
        <div className="mt-5 grid grid-cols-1 gap-5 border-t border-gray-100 pt-4">
          {data.topSources.length > 0 && <Breakdown title="Where readers came from" rows={data.topSources.map((s) => ({ label: sourceLabel(s.source), count: s.count }))} />}
          {data.sharesByChannel.length > 0 && <Breakdown title="Shared via" rows={data.sharesByChannel.map((s) => ({ label: channelLabel(s.channel), count: s.count }))} />}
        </div>
      )}
    </Card>
  );
}

function Breakdown({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div>
      <p className="mb-2 text-label text-gray-900">{title}</p>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.label} className="text-caption">
            <div className="flex justify-between text-gray-700">
              <span className="truncate pr-2">{r.label}</span>
              <span className="tabular-nums">{r.count}</span>
            </div>
            <div className="mt-0.5 h-1.5 rounded-full bg-gray-100">
              <div className="h-full rounded-full bg-brand-blue/70" style={{ width: `${(r.count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
