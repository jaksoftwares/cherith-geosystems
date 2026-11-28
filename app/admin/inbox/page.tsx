import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth/require-admin";
import { LEAD_SOURCES, normalizeLead, type LeadSource } from "@/lib/admin/leads";
import { ErrorNotice, PageHeader } from "@/components/admin/ui";
import { InboxView } from "@/components/admin/inbox-view";

export const metadata = { title: "Inbox | Cherith Admin" };

const PAGE_SIZE = 25;

type SearchParams = { type?: string; q?: string; page?: string; show?: string };

export default async function InboxPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const admin = await getAdmin();
  if (!admin) redirect("/auth/login");
  const { supabase } = admin;

  const params = await searchParams;
  const typeKey = LEAD_SOURCES.some((s) => s.key === params.type) ? params.type! : null;
  const unreadOnly = params.show === "unread";
  // Characters PostgREST treats as syntax in an or() filter are stripped from the search.
  const q = (params.q ?? "").replace(/[,()*%\\]/g, " ").trim().slice(0, 80);
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);

  // Applies the search and unread filters to a query on one lead table.
  // read_at may not exist before migration 20261129000003; the unread filter
  // then falls back to status = 'New' (see `withFallback` below).
  type Query = ReturnType<ReturnType<typeof supabase.from>["select"]>;
  const applyFilters = (query: Query, useReadAt: boolean): Query => {
    let qy = query;
    if (q) qy = qy.or(`name.ilike.%${q}%,email.ilike.%${q}%`);
    if (unreadOnly) qy = useReadAt ? qy.is("read_at", null) : qy.eq("status", "New");
    return qy;
  };

  async function withFallback<T extends { error: unknown }>(run: (useReadAt: boolean) => PromiseLike<T>): Promise<T> {
    const first = await run(true);
    return first.error && unreadOnly ? run(false) : first;
  }

  // Counts per type (for the tabs), with the current search and unread filter applied.
  const counts = await Promise.all(
    LEAD_SOURCES.map((s) =>
      withFallback((useReadAt) => applyFilters(supabase.from(s.table).select("id", { count: "exact", head: true }), useReadAt)).then(
        (r) => r.count ?? 0
      )
    )
  );
  const countByKey = Object.fromEntries(LEAD_SOURCES.map((s, i) => [s.key, counts[i]]));
  const allCount = counts.reduce((a, b) => a + b, 0);

  // To show rows N..N+25 of the merged, date-sorted list, take the newest
  // page*25 rows from each table, merge, sort and slice. This is exact.
  const sources: LeadSource[] = typeKey ? LEAD_SOURCES.filter((s) => s.key === typeKey) : [...LEAD_SOURCES];
  const limit = page * PAGE_SIZE;
  const results = await Promise.all(
    sources.map((s) =>
      withFallback((useReadAt) =>
        applyFilters(supabase.from(s.table).select("*"), useReadAt)
          .order("created_at", { ascending: false })
          .limit(limit)
      ).then((r) => ({ source: s, rows: (r.data ?? []) as Record<string, unknown>[], error: r.error }))
    )
  );
  const loadError = results.find((r) => r.error)?.error as { message?: string } | undefined;

  const leads = results
    .flatMap((r) => r.rows.map((row) => normalizeLead(r.source, row)))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const total = typeKey ? countByKey[typeKey] : allCount;

  return (
    <div>
      <PageHeader title="Inbox" description="Inquiries from the website's forms. Opening one marks it as read." />
      {loadError && (
        <div className="mb-4">
          <ErrorNotice title="Couldn't load some inquiries">{loadError.message}</ErrorNotice>
        </div>
      )}
      <InboxView
        // Remount on every new page or filter so the list state matches the URL.
        key={JSON.stringify([typeKey, q, page, unreadOnly])}
        leads={leads}
        filters={{ type: typeKey, q, page, unreadOnly }}
        counts={{ all: allCount, ...countByKey }}
        total={total}
        pageSize={PAGE_SIZE}
      />
    </div>
  );
}
