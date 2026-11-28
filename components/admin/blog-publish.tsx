"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addDays, format, formatDistanceToNow, nextMonday, set } from "date-fns";
import { CalendarClock, CheckCircle2, Circle, Copy, ExternalLink, Eye, Globe, Loader2, PencilLine, Send, X } from "lucide-react";
import type { PostStatus } from "@/app/admin/blog/status";
import { Button, Field, Input, buttonClass, iconButtonClass } from "@/components/admin/ui";
import { SocialIcon, WhatsAppIcon } from "@/components/social-icons";
import { cn } from "@/lib/cn";

export type ChecklistItem = { label: string; done: boolean; important: boolean; hint?: string };

/** "2026-12-17T08:00" for <input type="datetime-local"> in the browser's timezone. */
export function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function timeZoneLabel() {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZoneName: "short" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value ?? "";
  } catch {
    return "";
  }
}

const at8 = (d: Date) => set(d, { hours: 8, minutes: 0, seconds: 0, milliseconds: 0 });

/* ────────────────────────────── Status panel ────────────────────────────── */

/**
 * Top of the sidebar: says plainly where the post stands and offers only the
 * actions that make sense in that state.
 */
export function PublishPanel({
  liveStatus,
  publishedAt,
  publicUrl,
  previewUrl,
  isSubmitting,
  isDirty,
  onSave,
  onOpenPublish,
  onUnpublish,
}: {
  liveStatus: PostStatus;
  publishedAt: string | null;
  publicUrl: string | null;
  /** Full-page preview of the last saved version; null until the post is first saved. */
  previewUrl: string | null;
  isSubmitting: boolean;
  isDirty: boolean;
  onSave: () => void;
  onOpenPublish: (mode: "now" | "schedule") => void;
  onUnpublish: () => void;
}) {
  const when = publishedAt ? new Date(publishedAt) : null;

  return (
    <section className="rounded-card border border-gray-200 bg-white shadow-card">
      <div
        className={cn(
          "flex items-start gap-3 rounded-t-card border-b px-5 py-4",
          liveStatus === "published" && "border-emerald-100 bg-emerald-50",
          liveStatus === "scheduled" && "border-purple-100 bg-purple-50",
          liveStatus === "draft" && "border-gray-100 bg-gray-50"
        )}
      >
        {liveStatus === "published" ? (
          <Globe className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-700" />
        ) : liveStatus === "scheduled" ? (
          <CalendarClock className="mt-0.5 h-5 w-5 flex-shrink-0 text-purple-700" />
        ) : (
          <PencilLine className="mt-0.5 h-5 w-5 flex-shrink-0 text-gray-500" />
        )}
        <div className="min-w-0">
          <p className="text-section-title text-gray-900">
            {liveStatus === "published" ? "Live on the website" : liveStatus === "scheduled" ? "Scheduled" : "Draft"}
          </p>
          <p className="text-caption text-gray-600">
            {liveStatus === "published" && when && `Published ${format(when, "d MMM yyyy")}`}
            {liveStatus === "scheduled" && when && (
              <>
                Goes live {format(when, "EEE d MMM yyyy, HH:mm")} ({formatDistanceToNow(when, { addSuffix: true })}). It
                will appear on the blog by itself.
              </>
            )}
            {liveStatus === "draft" && "Only you can see it. Save as often as you like, then publish when it's ready."}
          </p>
        </div>
      </div>

      <div className="space-y-2 p-5">
        {previewUrl && (
          <a href={previewUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost", "sm", "w-full")} title="Opens the last saved version in a new tab">
            <Eye /> {isDirty ? "Preview last saved version" : "Preview full page"}
          </a>
        )}
        {liveStatus === "draft" && (
          <>
            <Button className="w-full" onClick={() => onOpenPublish("now")} disabled={isSubmitting}>
              <Send /> Publish…
            </Button>
            <Button variant="secondary" className="w-full" onClick={onSave} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isDirty ? "Save draft" : "Draft saved"}
            </Button>
          </>
        )}

        {liveStatus === "scheduled" && (
          <>
            <Button className="w-full" onClick={onSave} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isDirty ? "Save changes" : "No unsaved changes"}
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" size="sm" onClick={() => onOpenPublish("schedule")} disabled={isSubmitting}>
                Change time
              </Button>
              <Button variant="secondary" size="sm" onClick={() => onOpenPublish("now")} disabled={isSubmitting}>
                Publish now
              </Button>
            </div>
            <button type="button" onClick={onUnpublish} disabled={isSubmitting} className="w-full pt-1 text-caption text-gray-500 hover:text-brand-red">
              Cancel schedule and keep as draft
            </button>
          </>
        )}

        {liveStatus === "published" && (
          <>
            <Button className="w-full" onClick={onSave} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isDirty ? "Update post" : "No unsaved changes"}
            </Button>
            {publicUrl && (
              <a href={publicUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "md", "w-full")}>
                <ExternalLink /> View on website
              </a>
            )}
            <button type="button" onClick={onUnpublish} disabled={isSubmitting} className="w-full pt-1 text-caption text-gray-500 hover:text-brand-red">
              Unpublish and move back to drafts
            </button>
          </>
        )}
      </div>
    </section>
  );
}

/* ────────────────────────────── Review dialog ────────────────────────────── */

/**
 * "Ready to publish?" review step: what readers will see, what's missing,
 * and when it should go live.
 */
export function PublishDialog({
  open,
  initialMode,
  initialTime,
  title,
  summary,
  coverImage,
  publicPath,
  checklist,
  isSubmitting,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  initialMode: "now" | "schedule";
  initialTime?: string;
  title: string;
  summary: string;
  coverImage: string;
  publicPath: string;
  checklist: ChecklistItem[];
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: (choice: { mode: "now" } | { mode: "schedule"; localTime: string }) => void;
}) {
  const [mode, setMode] = useState<"now" | "schedule">(initialMode);
  const [localTime, setLocalTime] = useState(initialTime || toLocalInput(at8(addDays(new Date(), 1))));
  // Current time as state (refreshed every 30 s) so render stays pure.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    // Reset the choice each time the dialog opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(initialMode);
    setLocalTime(initialTime || toLocalInput(at8(addDays(new Date(), 1))));
  }, [open, initialMode, initialTime]);

  if (!open) return null;

  const chosen = new Date(localTime);
  const validTime = !isNaN(chosen.getTime()) && chosen.getTime() > now + 60_000;
  const missingImportant = checklist.filter((c) => !c.done && c.important);
  const tz = timeZoneLabel();

  const quick: { label: string; date: Date }[] = [
    { label: "Tomorrow, 08:00", date: at8(addDays(now, 1)) },
    { label: "Monday, 08:00", date: at8(nextMonday(now)) },
    { label: "In a week, 08:00", date: at8(addDays(now, 7)) },
  ];

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="publish-title">
      <div className="absolute inset-0 bg-gray-900/40" onClick={() => !isSubmitting && onCancel()} />
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-card bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 id="publish-title" className="text-section-title text-gray-900">
            Ready to publish?
          </h2>
          <button type="button" onClick={onCancel} className={iconButtonClass()} aria-label="Close" disabled={isSubmitting}>
            <X />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* What readers will see */}
          <div>
            <p className="mb-2 text-label text-gray-900">How it will look on the blog</p>
            <div className="flex gap-4 rounded-control border border-gray-200 p-3">
              <div className="h-20 w-28 flex-shrink-0 overflow-hidden rounded-md bg-gray-100">
                {coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverImage} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center px-2 text-center text-caption text-amber-700">No cover image</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="line-clamp-2 font-cherith text-base font-semibold text-gray-900">{title || "Untitled post"}</p>
                <p className="mt-1 line-clamp-2 text-caption text-gray-600">{summary || "A summary will be taken from the start of the article."}</p>
                <p className="mt-1 truncate text-caption text-gray-400">cherith.co.ke{publicPath}</p>
              </div>
            </div>
          </div>

          {/* Checklist */}
          <div>
            <p className="mb-2 text-label text-gray-900">
              {missingImportant.length ? `${missingImportant.length} important ${missingImportant.length === 1 ? "thing" : "things"} to check` : "Checklist"}
            </p>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {checklist.map((item) => (
                <li key={item.label} className="flex items-start gap-2 text-caption">
                  {item.done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className={cn("mt-0.5 h-4 w-4 flex-shrink-0", item.important ? "text-amber-500" : "text-gray-300")} />
                  )}
                  <span className={item.done ? "text-gray-500" : "text-gray-800"}>{item.label}</span>
                </li>
              ))}
            </ul>
            {missingImportant.length > 0 && (
              <p className="mt-2 text-caption text-amber-700">You can still publish, but the post will look better with these done.</p>
            )}
          </div>

          {/* When */}
          <fieldset>
            <legend className="mb-2 text-label text-gray-900">When should it go live?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["now", "Right now", "Appears on the blog straight away."],
                  ["schedule", "Schedule for later", "Appears by itself at the time you choose."],
                ] as const
              ).map(([value, label, hint]) => (
                <label
                  key={value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-control border px-3 py-2.5 transition-colors",
                    mode === value ? "border-brand-blue bg-brand-blue/5" : "border-gray-200 hover:bg-gray-50"
                  )}
                >
                  <input type="radio" name="publish-when" checked={mode === value} onChange={() => setMode(value)} className="mt-0.5 h-4 w-4 text-brand-blue" />
                  <span>
                    <span className="block text-label text-gray-900">{label}</span>
                    <span className="block text-caption text-gray-500">{hint}</span>
                  </span>
                </label>
              ))}
            </div>

            {mode === "schedule" && (
              <div className="mt-4 space-y-3 rounded-control border border-gray-200 bg-gray-50 p-4">
                <div className="flex flex-wrap gap-2">
                  {quick.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => setLocalTime(toLocalInput(q.date))}
                      className={cn(
                        "h-8 rounded-full border px-3 text-caption transition-colors",
                        localTime === toLocalInput(q.date) ? "border-brand-blue bg-brand-blue text-white" : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"
                      )}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
                <Field
                  label="Date and time"
                  htmlFor="publish-at"
                  error={localTime && !validTime ? "Pick a time in the future." : undefined}
                  hint={tz ? `Your local time (${tz}).` : "Your local time."}
                >
                  <Input id="publish-at" type="datetime-local" value={localTime} min={toLocalInput(new Date(now))} onChange={(e) => setLocalTime(e.target.value)} />
                </Field>
                {validTime && (
                  <p className="text-body text-gray-800">
                    Goes live <span className="font-semibold">{format(chosen, "EEEE d MMMM yyyy 'at' HH:mm")}</span> ({formatDistanceToNow(chosen, { addSuffix: true })}).
                  </p>
                )}
              </div>
            )}
          </fieldset>
        </div>

        <footer className="flex justify-end gap-2 border-t border-gray-200 px-5 py-3">
          <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Not yet
          </Button>
          <Button
            onClick={() => onConfirm(mode === "now" ? { mode: "now" } : { mode: "schedule", localTime })}
            disabled={isSubmitting || (mode === "schedule" && !validTime)}
          >
            {isSubmitting ? <Loader2 className="animate-spin" /> : mode === "now" ? <Send /> : <CalendarClock />}
            {mode === "now" ? "Publish now" : "Schedule post"}
          </Button>
        </footer>
      </div>
    </div>
  );
}

/* ────────────────────────────── Done dialog ────────────────────────────── */

export type PublishOutcome = { kind: "published" | "scheduled"; slug: string; title: string; when: string };

/** Shown right after publishing or scheduling: confirmation and next steps. */
export function PublishedDialog({ outcome, onClose }: { outcome: PublishOutcome | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  if (!outcome) return null;

  const url = typeof window !== "undefined" ? `${window.location.origin}/blogs/${outcome.slug}` : `/blogs/${outcome.slug}`;
  const tagged = (source: string) => `${url}?utm_source=${source}&utm_medium=social&utm_campaign=blog_share`;
  const when = new Date(outcome.when);
  const live = outcome.kind === "published";

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="published-title">
      <div className="absolute inset-0 bg-gray-900/40" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-card bg-white p-6 shadow-xl">
        <div className={cn("mb-4 flex h-12 w-12 items-center justify-center rounded-full", live ? "bg-emerald-100 text-emerald-700" : "bg-purple-100 text-purple-700")}>
          {live ? <CheckCircle2 className="h-6 w-6" /> : <CalendarClock className="h-6 w-6" />}
        </div>
        <h2 id="published-title" className="font-cherith text-page-title text-gray-900">
          {live ? "Your post is live" : "Your post is scheduled"}
        </h2>
        <p className="mt-1 text-body text-gray-600">
          {live ? (
            <>“{outcome.title}” is now on the blog and the home page.</>
          ) : (
            <>
              “{outcome.title}” goes live <span className="font-medium text-gray-900">{format(when, "EEEE d MMMM 'at' HH:mm")}</span> (
              {formatDistanceToNow(when, { addSuffix: true })}). Nothing else to do: it appears on the blog, the home page and in Google&apos;s sitemap by itself.
              You can change the time from this page any time before then.
            </>
          )}
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-control border border-gray-200 bg-gray-50 px-3 py-2">
          <span className="min-w-0 flex-1 truncate text-caption text-gray-700">{url}</span>
          <button
            type="button"
            className={iconButtonClass()}
            aria-label="Copy link"
            onClick={async () => {
              await navigator.clipboard.writeText(live ? tagged("link") : url);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <CheckCircle2 /> : <Copy />}
          </button>
        </div>

        {live && (
          <div className="mt-4">
            <p className="mb-2 text-label text-gray-900">Share it now</p>
            <div className="flex flex-wrap gap-2">
              <a href={`https://wa.me/?text=${encodeURIComponent(`${outcome.title} ${tagged("whatsapp")}`)}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
                <WhatsAppIcon className="h-4 w-4" /> WhatsApp
              </a>
              <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(tagged("linkedin"))}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
                <SocialIcon network="linkedin" /> LinkedIn
              </a>
              <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(tagged("facebook"))}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
                <SocialIcon network="facebook" /> Facebook
              </a>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Link href="/admin/blog" className={buttonClass("ghost")}>
            All posts
          </Link>
          {live && (
            <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}>
              <ExternalLink /> View post
            </a>
          )}
          <Button onClick={onClose}>Keep editing</Button>
        </div>
      </div>
    </div>
  );
}
