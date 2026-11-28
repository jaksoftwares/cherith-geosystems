"use client";

import { useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import type { MediaItem } from "@/app/admin/media/actions";
import type { MediaKind, UploadFolder } from "@/lib/admin/upload-config";
import { mediaMarkdown } from "@/lib/admin/upload";
import { parseVideoEmbed } from "@/lib/video-embed";
import { Button, Field, Input, iconButtonClass } from "@/components/admin/ui";
import { MediaBrowser } from "@/components/admin/media-browser";
import { cn } from "@/lib/cn";

type Tab = "library" | "embed";

/**
 * Modal for adding media to an article: upload or pick from the library, then
 * add a description and caption; or paste a YouTube/Vimeo link.
 * Calls onInsert with ready-to-insert markdown.
 */
export function MediaPicker({
  open,
  onClose,
  onInsert,
  folder = "blog",
  allow = ["image", "video", "document"],
}: {
  open: boolean;
  onClose: () => void;
  onInsert: (markdown: string) => void;
  folder?: UploadFolder;
  allow?: MediaKind[];
}) {
  const [tab, setTab] = useState<Tab>("library");
  const [picked, setPicked] = useState<MediaItem | null>(null);
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [embedUrl, setEmbedUrl] = useState("");
  const [embedCaption, setEmbedCaption] = useState("");

  if (!open) return null;

  const reset = () => {
    setPicked(null);
    setAlt("");
    setCaption("");
    setEmbedUrl("");
    setEmbedCaption("");
    setTab("library");
  };
  const close = () => {
    reset();
    onClose();
  };
  const insert = (markdown: string) => {
    onInsert(markdown);
    reset();
    onClose();
  };

  const embed = parseVideoEmbed(embedUrl);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="media-title">
      <div className="absolute inset-0 bg-gray-900/40" onClick={close} />
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-card bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
          <div className="flex items-center gap-2">
            {picked && (
              <button type="button" onClick={() => setPicked(null)} className={iconButtonClass()} aria-label="Back to library">
                <ArrowLeft />
              </button>
            )}
            <h2 id="media-title" className="text-section-title text-gray-900">
              {picked ? "Describe this file" : "Add media"}
            </h2>
          </div>
          <button type="button" onClick={close} className={iconButtonClass()} aria-label="Close">
            <X />
          </button>
        </header>

        {!picked && (
          <div className="flex gap-1 border-b border-gray-100 px-5 pt-3">
            {(
              [
                ["library", "Upload or choose"],
                ["embed", "YouTube or Vimeo link"],
              ] as [Tab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={cn(
                  "-mb-px border-b-2 px-3 pb-2 text-label transition-colors",
                  tab === key ? "border-brand-blue text-brand-blue" : "border-transparent text-gray-600 hover:text-gray-900"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">
          {picked ? (
            <div className="grid gap-5 sm:grid-cols-[200px_1fr]">
              <div className="overflow-hidden rounded-control border border-gray-200 bg-gray-50">
                {picked.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={picked.thumbnail} alt="" className="aspect-[4/3] w-full object-cover" />
                ) : (
                  <p className="p-4 text-caption text-gray-600">{picked.name}</p>
                )}
              </div>
              <div className="space-y-4">
                {picked.kind === "image" && (
                  <Field
                    label="Describe the image"
                    htmlFor="media-alt"
                    hint="For people using screen readers, and for Google. E.g. “Surveyor measuring a boundary beacon with an RTK pole”."
                  >
                    <Input id="media-alt" value={alt} onChange={(e) => setAlt(e.target.value)} autoFocus />
                  </Field>
                )}
                {picked.kind !== "document" && (
                  <Field label="Caption (optional)" htmlFor="media-caption" hint="Shown under the image or video.">
                    <Input id="media-caption" value={caption} onChange={(e) => setCaption(e.target.value)} />
                  </Field>
                )}
                {picked.kind === "document" && (
                  <p className="text-body text-gray-600">This adds a download link for “{picked.name}”.</p>
                )}
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" onClick={() => setPicked(null)}>
                    Back
                  </Button>
                  <Button
                    onClick={() =>
                      insert(mediaMarkdown({ kind: picked.kind, url: picked.url, name: picked.name, alt, caption }))
                    }
                    disabled={picked.kind === "image" && !alt.trim()}
                  >
                    Insert into article
                  </Button>
                </div>
              </div>
            </div>
          ) : tab === "library" ? (
            <MediaBrowser mode="pick" allow={allow} folder={folder} onPick={setPicked} />
          ) : (
            <div className="space-y-4">
              <Field
                label="Video link"
                htmlFor="embed-url"
                hint="Paste a YouTube or Vimeo link. The video plays inside the article."
                error={embedUrl && !embed ? "That doesn't look like a YouTube or Vimeo link." : undefined}
              >
                <Input id="embed-url" value={embedUrl} onChange={(e) => setEmbedUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" autoFocus />
              </Field>
              {embed && (
                <div className="aspect-video overflow-hidden rounded-control bg-gray-900">
                  <iframe src={embed.src} title="Video preview" className="h-full w-full" allow="encrypted-media; picture-in-picture" allowFullScreen />
                </div>
              )}
              <Field label="Caption (optional)" htmlFor="embed-caption">
                <Input id="embed-caption" value={embedCaption} onChange={(e) => setEmbedCaption(e.target.value)} />
              </Field>
              <div className="flex justify-end">
                <Button
                  disabled={!embed}
                  onClick={() => insert(`[${embedCaption.trim() || "Watch the video"}](${embedUrl.trim()})`)}
                >
                  Insert video
                </Button>
              </div>
              <p className="text-caption text-gray-500">
                The link goes in on its own line. On the website it becomes a player; anywhere else it stays a normal link.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
