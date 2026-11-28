"use client";

import { useState, useTransition, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Mail,
  Phone,

  Trash2,
  Send,
  MapPin,
  Search,
  Clock,
  Briefcase,
  Info,
  X,
  ChevronRight,
  MessageSquare,
  RefreshCw,
  EyeOff,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/admin/toast";
import { Badge, EmptyState, LEAD_STATUS_VARIANT, buttonClass, inputClass } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import {
  deleteLead,
  updateLeadStatus,
  replyToLead,
  getMessageReplies,
  markLeadRead,
  MessageType,
  MessageReply,
} from "@/app/admin/inbox/actions";
import { NormalizedMessage } from "@/app/admin/inbox/types";

// ─── Badges ───────────────────────────────────────────────────────────────────
const STATUS_STYLES: Record<string, string> = {
  New:        "bg-brand-red text-white",
  Processing: "bg-brand-blue text-white",
  Resolved:   "bg-emerald-600 text-white",
};

function TypeBadge({ type }: { type: string }) {
  return <Badge variant="gray">{type.replace(" Request", "")}</Badge>;
}

function StatusBadge({ status }: { status: string }) {
  return <Badge variant={LEAD_STATUS_VARIANT[status] ?? "gray"}>{status}</Badge>;
}

// ─── Helper ───────────────────────────────────────────────────────────────────
function getSnippet(lead: NormalizedMessage): string {
  return (
    lead.message ??
    lead.description ??
    lead.details ??
    (
      (lead.topic ? `Topic: ${lead.topic}` : "") ||
      (lead.service ? `Service: ${lead.service}` : "") ||
      (lead.survey_type ? `Survey type: ${lead.survey_type}` : "") ||
      "No message content provided."
    )
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
type InboxFilters = { type: string | null; q: string; page: number; unreadOnly: boolean };

const TABS: { key: string | null; label: string }[] = [
  { key: null, label: "All" },
  { key: "inquiry", label: "General" },
  { key: "survey", label: "Survey" },
  { key: "quote", label: "Quote" },
  { key: "consultation", label: "Consultation" },
];

function inboxHref(f: InboxFilters, changes: Partial<InboxFilters>) {
  const next = { ...f, page: 1, ...changes };
  const params = new URLSearchParams();
  if (next.type) params.set("type", next.type);
  if (next.q) params.set("q", next.q);
  if (next.unreadOnly) params.set("show", "unread");
  if (next.page > 1) params.set("page", String(next.page));
  const qs = params.toString();
  return qs ? `/admin/inbox?${qs}` : "/admin/inbox";
}

export function InboxView({
  leads: initialLeads,
  filters,
  counts,
  total,
  pageSize,
}: {
  leads: NormalizedMessage[];
  filters: InboxFilters;
  counts: Record<string, number>;
  total: number;
  pageSize: number;
}) {
  const [leads, setLeads] = useState(initialLeads);
  const [selectedLead, setSelectedLead] = useState<NormalizedMessage | null>(null);
  const [replyText, setReplyText] = useState("");
  const [isPending, startTransition] = useTransition();
  const [replies, setReplies] = useState<MessageReply[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(false);

  const showToast = useToast();

  // Opening a lead marks it read. Its workflow status is only changed on purpose.
  const openLead = useCallback((lead: NormalizedMessage) => {
    setSelectedLead(lead);
    setReplyText("");
    setReplies([]);
    setLoadingReplies(true);
    if (!lead.read_at) {
      const readAt = new Date().toISOString();
      setLeads((prev) => prev.map((l) => (l.id === lead.id && l.type === lead.type ? { ...l, read_at: readAt } : l)));
      setSelectedLead({ ...lead, read_at: readAt });
      markLeadRead(lead.id, lead.type, true).catch(console.error);
    }
  }, []);

  const markUnread = (lead: NormalizedMessage) => {
    startTransition(async () => {
      const result = await markLeadRead(lead.id, lead.type, false);
      if (result?.success) {
        setLeads((prev) => prev.map((l) => (l.id === lead.id && l.type === lead.type ? { ...l, read_at: null } : l)));
        setSelectedLead(null);
        showToast("success", "Marked as unread.");
      } else {
        showToast("error", result?.error ?? "Couldn't mark as unread.");
      }
    });
  };

  // Load reply history whenever a message is opened
  useEffect(() => {
    if (!selectedLead) return;
    getMessageReplies(selectedLead.id).then(({ replies: r }) => {
      setReplies(r ?? []);
    }).finally(() => setLoadingReplies(false));
  }, [selectedLead?.id]);


  const handleDelete = (id: string, type: MessageType) => {
    if (!confirm("Permanently delete this inquiry?")) return;
    startTransition(async () => {
      const result = await deleteLead(id, type);
      if (result?.success) {
        setLeads((prev) => prev.filter((l) => l.id !== id));
        if (selectedLead?.id === id) setSelectedLead(null);
        showToast("success", "Inquiry deleted.");
      } else {
        showToast("error", result?.error ?? "Failed to delete.");
      }
    });
  };

  const handleStatusUpdate = (id: string, type: MessageType, newStatus: string) => {
    startTransition(async () => {
      const result = await updateLeadStatus(id, type, newStatus);
      if (result?.success) {
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status: newStatus } : l)));
        if (selectedLead?.id === id) setSelectedLead((prev) => prev ? { ...prev, status: newStatus } : null);
        showToast("success", `Marked as ${newStatus}`);
      } else {
        showToast("error", result?.error ?? "Failed to update status.");
      }
    });
  };

  const handleReply = () => {
    if (!replyText.trim() || !selectedLead) return;
    startTransition(async () => {
      const result = await replyToLead(selectedLead.id, selectedLead.email, replyText, selectedLead.type);
      if (result?.success) {
        showToast("success", `Reply sent to ${selectedLead.email}`);
        setReplyText("");
        // Optimistic update: mark as Resolved
        setLeads((prev) => prev.map((l) => (l.id === selectedLead.id ? { ...l, status: "Resolved" } : l)));
        setSelectedLead((prev) => prev ? { ...prev, status: "Resolved" } : null);
        // Refresh reply history from DB
        const { replies: r } = await getMessageReplies(selectedLead.id);
        setReplies(r ?? []);
      } else {
        showToast("error", result?.error ?? "Failed to send reply.");
      }
    });
  };

  const firstShown = total === 0 ? 0 : (filters.page - 1) * pageSize + 1;
  const lastShown = Math.min(total, filters.page * pageSize);
  const hasPrev = filters.page > 1;
  const hasNext = lastShown < total;
  const isFiltered = Boolean(filters.q || filters.type || filters.unreadOnly);

  return (
    <>
      {/* Slide-Over Overlay */}
      <AnimatePresence>
        {selectedLead && (
          <>
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedLead(null)}
              className="fixed inset-0 bg-gray-900/30 z-40"
            />

            {/* Drawer */}
            <motion.aside
              key="drawer"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.2 }}
              className="fixed top-0 right-0 h-full w-full max-w-xl bg-white shadow-2xl z-50 flex flex-col"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-white sticky top-0 z-10">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-brand-blue/10 text-brand-blue flex items-center justify-center font-semibold flex-shrink-0">
                    {selectedLead.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-section-title text-gray-900">{selectedLead.name}</h2>
                    <TypeBadge type={selectedLead.type} />
                  </div>
                </div>
                <button
                  onClick={() => setSelectedLead(null)}
                  className="w-9 h-9 flex items-center justify-center rounded-control text-gray-400 hover:text-brand-red hover:bg-red-50 transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto">

                {/* ── Status + Actions Bar ── */}
                <div className="flex items-center justify-between px-6 py-4 bg-gray-50/80 border-b border-gray-100">
                  <div className="flex bg-white p-1 rounded-control border border-gray-100 gap-1">
                    {(["New", "Processing", "Resolved"] as const).map((s) => (
                      <button
                        key={s}
                        disabled={isPending}
                        onClick={() => handleStatusUpdate(selectedLead.id, selectedLead.type, s)}
                        className={`px-3 h-7 rounded-md text-label transition-colors ${
                          selectedLead.status === s
                            ? STATUS_STYLES[s]
                            : "text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => markUnread(selectedLead)}
                    disabled={isPending}
                    className={buttonClass("ghost", "sm")}
                  >
                    <EyeOff className="w-4 h-4" />
                    Mark unread
                  </button>
                  <button
                    onClick={() => handleDelete(selectedLead.id, selectedLead.type)}
                    disabled={isPending}
                    title="Delete inquiry"
                    className={buttonClass("ghost", "sm", "hover:bg-red-50 hover:text-brand-red")}
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                  </div>
                </div>

                {/* ── Contact Meta ── */}
                <div className="px-6 py-6 space-y-3">
                  <h3 className="text-label font-semibold text-gray-900 mb-4">Contact Details</h3>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-start gap-3 p-3.5 rounded-control bg-gray-50 border border-gray-100">
                      <Mail className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-caption text-gray-500">Email</p>
                        <p className="text-body text-gray-900 mt-0.5 break-all">{selectedLead.email}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3.5 rounded-control bg-gray-50 border border-gray-100">
                      <Phone className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-caption text-gray-500">Phone</p>
                        <p className="text-body text-gray-900 mt-0.5">{selectedLead.phone ?? "Not provided"}</p>
                      </div>
                    </div>

                    {selectedLead.type === "Survey Request" && (
                      <>
                        {selectedLead.survey_type && (
                          <div className="flex items-start gap-3 p-3.5 rounded-control bg-gray-50 border border-gray-100">
                            <Briefcase className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="text-caption text-gray-500">Survey Type</p>
                              <p className="text-body text-gray-900 mt-0.5">{selectedLead.survey_type}</p>
                            </div>
                          </div>
                        )}
                        {selectedLead.location && (
                          <div className="flex items-start gap-3 p-3.5 rounded-control bg-gray-50 border border-gray-100">
                            <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="text-caption text-gray-500">Location</p>
                              <p className="text-body text-gray-900 mt-0.5">{selectedLead.location}</p>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {selectedLead.type === "Quote Request" && selectedLead.service && (
                      <div className="flex items-start gap-3 p-3.5 rounded-control bg-gray-50 border border-gray-100">
                        <Briefcase className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-caption text-gray-500">Service Requested</p>
                          <p className="text-body text-gray-900 mt-0.5">{selectedLead.service}</p>
                        </div>
                      </div>
                    )}

                    {selectedLead.type === "Consultation" && selectedLead.topic && (
                      <div className="flex items-start gap-3 p-3.5 rounded-control bg-gray-50 border border-gray-100 col-span-2">
                        <Info className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-caption text-gray-500">Topic</p>
                          <p className="text-body text-gray-900 mt-0.5">{selectedLead.topic}</p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start gap-3 p-3.5 rounded-control bg-gray-50 border border-gray-100">
                      <Clock className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-caption text-gray-500">Received</p>
                        <p className="text-body text-gray-900 mt-0.5">{format(new Date(selectedLead.created_at), "PPP · p")}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Original Message ── */}
                <div className="px-6 pb-6">
                  <h3 className="text-label font-semibold text-gray-900 mb-3">Message</h3>
                  <div className="p-4 rounded-control bg-gray-50 border border-gray-100 text-body text-gray-700 whitespace-pre-wrap">
                    {getSnippet(selectedLead)}
                  </div>
                </div>

                {/* ── Reply History ── */}
                <div className="px-6 pb-6">
                  <div className="flex items-center gap-2 mb-4">
                    <h3 className="text-label font-semibold text-gray-900">Reply History</h3>
                    {loadingReplies && <RefreshCw className="w-3 h-3 text-gray-300 animate-spin" />}
                  </div>

                  {replies.length === 0 && !loadingReplies ? (
                    <div className="flex flex-col items-center py-6 rounded-control border border-dashed border-gray-200 text-gray-400">
                      <MessageSquare className="w-6 h-6 mb-2 opacity-30" />
                      <p className="text-caption">No replies sent yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {replies.map((r) => (
                        <div key={r.id} className="p-4 rounded-control bg-brand-blue/5 border border-brand-blue/10">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-caption font-medium text-brand-blue">You replied</span>
                            <span className="text-caption text-gray-400">·</span>
                            <span className="text-caption text-gray-400">{formatDistanceToNow(new Date(r.sent_at), { addSuffix: true })}</span>
                          </div>
                          <p className="text-body text-gray-700 whitespace-pre-wrap">{r.reply_text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ── Reply Box (pinned to bottom) ── */}
              <div className="border-t border-gray-100 bg-white px-6 py-5">
                <h3 className="text-label font-semibold text-gray-900 mb-3">Write a Reply</h3>
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Type your reply to ${selectedLead.name}…`}
                  rows={4}
                  disabled={isPending}
                  className={cn(inputClass, "resize-none")}
                />
                <div className="flex items-center justify-between mt-3">
                  <p className="text-caption text-gray-500">
                    Sends to <span className="font-semibold">{selectedLead.email}</span> and saves to history.
                  </p>
                  <button
                    onClick={handleReply}
                    disabled={!replyText.trim() || isPending}
                    className={buttonClass("primary")}
                  >
                    {isPending ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    Send reply
                  </button>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ── Full Width Inbox Table ── */}
      <div className="bg-white rounded-card border border-gray-200 shadow-card overflow-hidden flex flex-col">

        {/* Table Toolbar */}
        <div className="px-4 py-4 md:px-6 border-b border-gray-100 flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
          <nav aria-label="Filter by form" className="flex gap-1 overflow-x-auto flex-wrap">
            {TABS.map((tab) => {
              const active = filters.type === tab.key;
              return (
                <Link
                  key={tab.label}
                  href={inboxHref(filters, { type: tab.key })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "whitespace-nowrap flex items-center gap-1.5 px-3 h-8 rounded-control text-label transition-colors",
                    active ? "bg-brand-blue/10 text-brand-blue" : "text-gray-600 hover:bg-gray-100"
                  )}
                >
                  {tab.label}
                  <span className="text-caption tabular-nums text-gray-400">{counts[tab.key ?? "all"] ?? 0}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex w-full lg:w-auto items-center gap-2">
            <Link
              href={inboxHref(filters, { unreadOnly: !filters.unreadOnly })}
              aria-pressed={filters.unreadOnly}
              className={cn(buttonClass(filters.unreadOnly ? "primary" : "secondary", "md"), "flex-shrink-0")}
            >
              Unread only
            </Link>
            <form action="/admin/inbox" method="get" className="relative w-full lg:w-72">
              {filters.type && <input type="hidden" name="type" value={filters.type} />}
              {filters.unreadOnly && <input type="hidden" name="show" value="unread" />}
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="search"
                name="q"
                defaultValue={filters.q}
                placeholder="Search name or email"
                className={cn(inputClass, "h-9 pl-9")}
                aria-label="Search inquiries"
              />
            </form>
          </div>
        </div>

        {/* Table Header */}
        <div className="hidden lg:grid grid-cols-[2fr_2fr_1.5fr_1fr_1fr_60px] gap-4 px-6 py-3 bg-gray-50/80 border-b border-gray-100">
          {["Sender", "Subject / Content", "Type", "Status", "Date", ""].map((h) => (
            <p key={h} className="text-overline uppercase text-gray-500">{h}</p>
          ))}
        </div>

        {/* Rows */}
        <div className="divide-y divide-gray-100">
          {leads.length === 0 ? (
            <EmptyState
              icon={Mail}
              title={isFiltered ? "No inquiries match these filters" : "No inquiries yet"}
              description={isFiltered ? "Change or clear the filters to see more." : "Messages from the website's forms will appear here."}
              action={isFiltered && <Link href="/admin/inbox" className={buttonClass("secondary")}>Clear filters</Link>}
            />
          ) : (
            leads.map((lead) => {
              const unread = !lead.read_at;
              const snippet = getSnippet(lead);
              return (
                <button
                  type="button"
                  key={`${lead.type}-${lead.id}`}
                  onClick={() => openLead(lead)}
                  className={`w-full text-left hover:bg-gray-50/80 transition-all group ${
                    unread ? "bg-white" : "bg-gray-50/40"
                  }`}
                >
                  {/* Mobile layout */}
                  <div className="lg:hidden px-5 py-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-body ${unread ? "font-semibold text-gray-900" : "text-gray-700"}`}>
                          {lead.name}
                          {unread && <span className="ml-2 w-1.5 h-1.5 inline-block rounded-full bg-brand-red" aria-label="Unread" />}
                        </p>
                        <p className="text-caption text-gray-500">{lead.email}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <StatusBadge status={lead.status} />
                        <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-brand-blue transition-colors" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <TypeBadge type={lead.type} />
                      <span className="text-caption text-gray-500">{format(new Date(lead.created_at), "MMM d, yyyy")}</span>
                    </div>
                    <p className="text-body text-gray-500 line-clamp-1">{snippet}</p>
                  </div>

                  {/* Desktop layout */}
                  <div className="hidden lg:grid grid-cols-[2fr_2fr_1.5fr_1fr_1fr_60px] gap-4 items-center px-6 py-4">
                    {/* Sender */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-control flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                        unread ? "bg-brand-red/10 text-brand-red" : "bg-gray-100 text-gray-500"
                      }`}>
                        {lead.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className={`text-body truncate ${unread ? "font-semibold text-gray-900" : "text-gray-700"}`}>
                          {lead.name}
                        </p>
                        <p className="text-caption text-gray-500 truncate">{lead.email}</p>
                      </div>
                    </div>

                    {/* Snippet */}
                    <p className="text-body text-gray-500 line-clamp-2 pr-4">{snippet}</p>

                    {/* Type */}
                    <div><TypeBadge type={lead.type} /></div>

                    {/* Status */}
                    <div><StatusBadge status={lead.status} /></div>

                    {/* Date */}
                    <p className="text-caption text-gray-500">
                      {format(new Date(lead.created_at), "MMM d")}
                    </p>

                    {/* Arrow */}
                    <div className="flex justify-end">
                      <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-brand-blue transition-colors" />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer: paging */}
        {total > 0 && (
          <div className="px-4 py-3 md:px-6 border-t border-gray-100 flex items-center justify-between gap-3">
            <p className="text-caption text-gray-500 tabular-nums">
              {firstShown}–{lastShown} of {total}
            </p>
            <div className="flex gap-2">
              {hasPrev ? (
                <Link href={inboxHref(filters, { page: filters.page - 1 })} className={buttonClass("secondary", "sm")}>
                  Newer
                </Link>
              ) : (
                <span className={cn(buttonClass("secondary", "sm"), "pointer-events-none opacity-50")}>Newer</span>
              )}
              {hasNext ? (
                <Link href={inboxHref(filters, { page: filters.page + 1 })} className={buttonClass("secondary", "sm")}>
                  Older
                </Link>
              ) : (
                <span className={cn(buttonClass("secondary", "sm"), "pointer-events-none opacity-50")}>Older</span>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
