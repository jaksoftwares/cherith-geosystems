import Link from "next/link";
import { formatDistanceToNow, subDays } from "date-fns";
import { ArrowRight, FileText, Mail, Briefcase, Map } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { StatsCard } from "@/components/admin/stats-card";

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

const STATUS_STYLES: Record<string, string> = {
  New: "bg-brand-red text-white",
  Processing: "bg-brand-blue text-white",
  Resolved: "bg-emerald-500 text-white",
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
    <div className="space-y-10 pb-12">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold font-cherith text-brand-blue mb-2">
          Welcome{data.firstName ? `, ${data.firstName}` : ""}
        </h1>
        <p className="text-gray-500 text-sm">
          {data.unreadLeads > 0
            ? `You have ${data.unreadLeads} unread ${data.unreadLeads === 1 ? "lead" : "leads"} waiting in the Inbox.`
            : "No unread leads. You're all caught up."}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard label="Unread leads" value={data.unreadLeads} color="red" />
        <StatsCard label="Leads in last 7 days" value={data.leadsThisWeek} color="blue" />
        <StatsCard label="Published posts" value={data.publishedPosts} color="green" />
        <StatsCard label="Draft posts" value={data.draftPosts} color="orange" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="p-8 border-b border-gray-50 flex items-center justify-between">
              <h3 className="text-2xl font-bold font-cherith text-brand-blue">Recent leads</h3>
              <Link href="/admin/inbox" className="text-xs font-semibold text-brand-red hover:underline flex items-center gap-2 group">
                Open Inbox <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>

            {data.recentLeads.length === 0 ? (
              <p className="p-10 text-center text-sm text-gray-400">No leads yet. New enquiries from the website will appear here.</p>
            ) : (
              <ul className="divide-y divide-gray-50">
                {data.recentLeads.map((lead) => (
                  <li key={`${lead.type}-${lead.id}`}>
                    <Link href="/admin/inbox" className="p-6 hover:bg-gray-50/50 transition-colors flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center font-bold text-xs bg-brand-blue/5 text-brand-blue">
                          {(lead.name || "?")
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-brand-blue truncate">{lead.name}</p>
                          <p className="text-xs text-gray-500">
                            {lead.type} · {formatDistanceToNow(new Date(lead.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold flex-shrink-0 ${
                          STATUS_STYLES[lead.status] ?? "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {lead.status}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="bg-white rounded-[2.5rem] p-8 border border-gray-100 shadow-sm">
            <h3 className="text-xl font-bold font-cherith text-brand-blue mb-6">Quick actions</h3>
            <div className="flex flex-col gap-3">
              {[
                { href: "/admin/inbox", label: "Answer leads", icon: Mail },
                { href: "/admin/blog/new", label: "Write a blog post", icon: FileText },
                { href: "/admin/projects/new", label: `Add a project (${data.projectCount} live)`, icon: Briefcase },
                { href: "/admin/services", label: "Edit services", icon: Map },
              ].map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="p-4 bg-zinc-50 hover:bg-brand-blue hover:text-white rounded-2xl border border-gray-100 transition-colors flex items-center gap-4 group text-sm font-medium"
                >
                  <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-brand-blue group-hover:bg-white/10 group-hover:text-white transition-colors">
                    <action.icon className="w-4 h-4" />
                  </span>
                  {action.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
