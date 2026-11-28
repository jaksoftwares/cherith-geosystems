"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, FileText, Film, Loader2, Trash2, UploadCloud } from "lucide-react";
import { deleteMedia, listMedia, type MediaItem } from "@/app/admin/media/actions";
import { uploadMedia, formatBytes } from "@/lib/admin/upload";
import { ACCEPT_ALL_MEDIA, MEDIA_RULES, type MediaKind, type UploadFolder } from "@/lib/admin/upload-config";
import { Button, EmptyState, ErrorNotice, iconButtonClass } from "@/components/admin/ui";
import { useToast } from "@/components/admin/toast";
import { cn } from "@/lib/cn";

type Filter = MediaKind | "all";

const FILTER_LABELS: Record<Filter, string> = { all: "All", image: "Images", video: "Videos", document: "Documents" };

type Uploading = { id: string; name: string; progress: number };

/**
 * Browse, upload and (in page mode) delete files in Cloudinary.
 * In pick mode, clicking a file calls onPick.
 */
export function MediaBrowser({
  mode,
  allow = ["image", "video", "document"],
  folder = "media",
  onPick,
}: {
  mode: "page" | "pick";
  allow?: MediaKind[];
  folder?: UploadFolder;
  onPick?: (item: MediaItem) => void;
}) {
  const toast = useToast();
  const filters: Filter[] = allow.length > 1 ? ["all", ...allow] : allow;
  const [filter, setFilter] = useState<Filter>(filters[0]);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploads, setUploads] = useState<Uploading[]>([]);
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(
    async (f: Filter, next: string | null) => {
      setLoading(true);
      setError(null);
      const result = await listMedia({ kind: f, cursor: next });
      if (result.ok) {
        const visible = result.data.items.filter((i) => allow.includes(i.kind));
        setItems((prev) => (next ? [...prev, ...visible] : visible));
        setCursor(result.data.nextCursor);
      } else {
        setError(result.error);
      }
      setLoading(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allow.join(",")]
  );

  useEffect(() => {
    load(filter, null);
  }, [filter, load]);

  async function handleFiles(files: FileList | File[]) {
    for (const file of Array.from(files)) {
      const id = `${file.name}-${Date.now()}-${Math.random()}`;
      setUploads((u) => [...u, { id, name: file.name, progress: 0 }]);
      try {
        const up = await uploadMedia(file, folder, {
          allow,
          onProgress: (p) => setUploads((u) => u.map((x) => (x.id === id ? { ...x, progress: p } : x))),
        });
        const item: MediaItem = {
          public_id: up.public_id,
          url: up.url,
          kind: up.kind,
          name: up.name,
          format: up.url.split(".").pop() ?? "",
          bytes: up.bytes,
          width: up.width,
          height: up.height,
          created_at: new Date().toISOString(),
          thumbnail:
            up.kind === "document"
              ? null
              : up.kind === "video"
                ? up.url.replace("/upload/", "/upload/c_fill,w_400,h_300/").replace(/\.[a-z0-9]+$/i, ".jpg")
                : up.url.replace("/upload/", "/upload/c_fill,w_400,h_300,q_auto,f_auto/"),
        };
        setItems((prev) => [item, ...prev]);
        if (mode === "pick" && onPick) onPick(item);
      } catch (err) {
        toast("error", err instanceof Error ? err.message : "Upload failed.");
      } finally {
        setUploads((u) => u.filter((x) => x.id !== id));
      }
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  async function remove(item: MediaItem) {
    if (!window.confirm(`Delete "${item.name}"? Anything that uses this file will show a broken link.`)) return;
    const result = await deleteMedia(item.public_id, item.kind);
    if (result.ok) {
      setItems((prev) => prev.filter((i) => i.public_id !== item.public_id));
      toast("success", "File deleted.");
    } else {
      toast("error", result.error);
    }
  }

  async function copy(item: MediaItem) {
    await navigator.clipboard.writeText(item.url);
    setCopied(item.public_id);
    setTimeout(() => setCopied(null), 1500);
  }

  const accept = allow.map((k) => MEDIA_RULES[k].types.join(",")).join(",") || ACCEPT_ALL_MEDIA;

  return (
    <div className="space-y-4">
      {/* Upload drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed px-4 py-6 text-center transition-colors",
          dragging ? "border-brand-blue bg-brand-blue/5" : "border-gray-200 bg-gray-50"
        )}
      >
        <UploadCloud className="h-6 w-6 text-gray-400" />
        <p className="text-body text-gray-700">
          Drag files here, or{" "}
          <button type="button" onClick={() => inputRef.current?.click()} className="font-medium text-brand-blue hover:underline">
            choose from your computer
          </button>
        </p>
        <p className="text-caption text-gray-500">{allow.map((k) => MEDIA_RULES[k].label).join(" · ")}</p>
        <input ref={inputRef} type="file" multiple accept={accept} className="hidden" onChange={(e) => e.target.files && handleFiles(e.target.files)} />
        {uploads.length > 0 && (
          <ul className="mt-2 w-full max-w-sm space-y-1.5 text-left">
            {uploads.map((u) => (
              <li key={u.id}>
                <div className="flex justify-between text-caption text-gray-600">
                  <span className="truncate pr-2">{u.name}</span>
                  <span className="tabular-nums">{u.progress}%</span>
                </div>
                <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-gray-200">
                  <div className="h-full bg-brand-blue transition-all" style={{ width: `${u.progress}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Filters */}
      {filters.length > 1 && (
        <div className="flex flex-wrap gap-1">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "h-8 rounded-control px-3 text-label transition-colors",
                filter === f ? "bg-brand-blue/10 text-brand-blue" : "text-gray-600 hover:bg-gray-100"
              )}
            >
              {FILTER_LABELS[f]}
            </button>
          ))}
        </div>
      )}

      {error && <ErrorNotice title="Couldn't load the library">{error}</ErrorNotice>}

      {/* Grid */}
      {!loading && items.length === 0 && !error ? (
        <EmptyState title="Nothing here yet" description="Upload a file above and it will appear here." />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.public_id} className="group overflow-hidden rounded-control border border-gray-200 bg-white">
              <button
                type="button"
                onClick={() => (mode === "pick" ? onPick?.(item) : copy(item))}
                className="relative block aspect-[4/3] w-full bg-gray-100"
                title={mode === "pick" ? `Use ${item.name}` : "Copy link"}
              >
                {item.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-gray-500">
                    <FileText className="h-8 w-8" />
                    <span className="text-caption uppercase">{item.format}</span>
                  </span>
                )}
                {item.kind === "video" && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-gray-900/70 px-1.5 py-0.5 text-caption text-white">
                    <Film className="h-3 w-3" /> Video
                  </span>
                )}
                {mode === "pick" && (
                  <span className="absolute inset-0 flex items-center justify-center bg-brand-blue/0 text-label font-medium text-white opacity-0 transition group-hover:bg-brand-blue/60 group-hover:opacity-100">
                    Use this
                  </span>
                )}
              </button>
              <div className="flex items-center gap-1 px-2 py-1.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-caption text-gray-900">{item.name}</p>
                  <p className="text-caption text-gray-500">{formatBytes(item.bytes)}</p>
                </div>
                {mode === "page" && (
                  <>
                    <button type="button" className={iconButtonClass()} onClick={() => copy(item)} aria-label={`Copy link to ${item.name}`} title="Copy link">
                      {copied === item.public_id ? <Check /> : <Copy />}
                    </button>
                    <button type="button" className={iconButtonClass("danger")} onClick={() => remove(item)} aria-label={`Delete ${item.name}`} title="Delete">
                      <Trash2 />
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {loading && (
        <div className="flex justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      )}
      {!loading && cursor && (
        <div className="flex justify-center">
          <Button variant="secondary" onClick={() => load(filter, cursor)}>
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
