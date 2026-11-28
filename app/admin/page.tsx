import Link from "next/link";
import { formatDistanceToNow, subDays } from "date-fns";
import { ArrowRight, FileText, Mail, Briefcase, Map } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { StatsCard } from "@/components/admin/stats-card";
import { Badge, ButtonLink, Card, EmptyState, LEAD_STATUS_VARIANT, PageHeader } from "@/components/admin/ui";

const LEAD_TABLES = [
  { table: "contacts", type: "General Inquiry" },
  { table: "survey_requests", type: "Survey Request" },
  { table: "quote_requests", type: "Quote Request" },
  { table: "consultations", type: "Consultation" },
] as const;

type RecentLead = {
  id: string;
  name: string;
  type: (typeof LEAD_TABLES)[number]["type"];
  status: string;
  created_at: string;
};


async function getDashboardData() {
  const supabase = await createClient();
  const weekAgo = subDays(new Date(), 7).toISOString();
  const nowIso = new Date().toISOString();

  const count = (q: PromiseLike<{ count: number | null }>) => Promise.resolve(q).then((r) => r.count ?? 0);

  const [
    { data: { user } },
    unreadCounts,
    weekCounts,
    recentLists,
    publishedPosts,
    draftPosts,
    projectCount,
  ] = await Promise.all([
    supabase.auth.getUser(),
    Promise.all(
      LEAD_TABLES.map(({ table }) =>
        count(supabase.from(table).select("id", { count: "exact", head: true }).eq("status", "New"))
      )
    ),
    Promise.all(
      LEAD_TABLES.map(({ table }) =>
        count(supabase.from(table).select("id", { count: "exact", head: true }).gte("created_at", weekAgo))
      )
    ),
    Promise.all(
      LEAD_TABLES.map(({ table, type }) =>
        supabase
          .from(table)
          .select("id, name, status, created_at")
          .order("created_at", { ascending: false })
          .limit(5)
          .then(({ data }) => (data ?? []).map((row) => ({ ...row, type }) as RecentLead))
      )
    ),
    count(
      supabase
        .from("blog_posts")
        .select("id", { count: "exact", head: true })
        .eq("published", true)
        .lte("published_at", nowIso)
    ),
    count(supabase.from("blog_posts").select("id", { count: "exact", head: true }).eq("published", false)),
    count(supabase.from("projects").select("id", { count: "exact", head: true })),
  ]);

  let firstName = "";
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
    firstName = profile?.full_name?.split(" ")[0] ?? "";
  }

  const recentLeads = recentLists
    .flat()
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  return {
    firstName,
    unreadLeads: unreadCounts.reduce((a, b) => a + b, 0),
    leadsThisWeek: weekCounts.reduce((a, b) => a + b, 0),
    publishedPosts,
    draftPosts,
    projectCount,
    recentLeads,
  };
}

export default async function AdminDashboard() {
  const data = await getDashboardData();

  return (
    <div className="space-y-6">
      <PageHeader
        title={data.firstName ? `Welcome, ${data.firstName}` : "Dashboard"}
        description={
          data.unreadLeads > 0
            ? `${data.unreadLeads} unread ${data.unreadLeads === 1 ? "lead is" : "leads are"} waiting in the Inbox.`
            : "No unread leads. You're all caught up."
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard label="Unread leads" value={data.unreadLeads} href="/admin/inbox" emphasis={data.unreadLeads > 0} />
        <StatsCard label="Leads in last 7 days" value={data.leadsThisWeek} href="/admin/inbox" />
        <StatsCard label="Published posts" value={data.publishedPosts} href="/admin/blog?status=published" />
        <StatsCard label="Draft posts" value={data.draftPosts} href="/admin/blog?status=draft" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          bodyClassName="p-0"
          title="Recent leads"
          actions={
            <ButtonLink href="/admin/inbox" variant="ghost" size="sm">
              Open Inbox <ArrowRight />
            </ButtonLink>
          }
        >
          {data.recentLeads.length === 0 ? (
            <EmptyState icon={Mail} title="No leads yet" description="New enquiries from the website will appear here." />
          ) : (
            <ul className="divide-y divide-gray-100">
              {data.recentLeads.map((lead) => (
                <li key={`${lead.type}-${lead.id}`}>
                  <Link href="/admin/inbox" className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-gray-50">
                    <div className="min-w-0">
                      <p className="truncate text-body font-medium text-gray-900">{lead.name}</p>
                      <p className="text-caption text-gray-500">
                        {lead.type} · {formatDistanceToNow(new Date(lead.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    <Badge variant={LEAD_STATUS_VARIANT[lead.status] ?? "gray"}>{lead.status}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Quick actions" bodyClassName="p-2">
          <ul>
            {[
              { href: "/admin/inbox", label: "Answer leads", icon: Mail },
              { href: "/admin/blog/new", label: "Write a blog post", icon: FileText },
              { href: "/admin/projects/new", label: "Add a project", hint: `${data.projectCount} in portfolio`, icon: Briefcase },
              { href: "/admin/services", label: "Edit services", icon: Map },
            ].map((action) => (
              <li key={action.href}>
                <Link href={action.href} className="flex items-center gap-3 rounded-control px-3 py-2.5 text-body text-gray-700 hover:bg-gray-50 hover:text-gray-900">
                  <action.icon className="h-4 w-4 text-gray-400" />
                  <span className="flex-1">{action.label}</span>
                  {action.hint && <span className="text-caption text-gray-400">{action.hint}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
