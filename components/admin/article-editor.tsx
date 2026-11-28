"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Eye, ImagePlus, PencilLine } from "lucide-react";
import { uploadMedia, mediaMarkdown } from "@/lib/admin/upload";
import { mediaKindOf, type UploadFolder } from "@/lib/admin/upload-config";
import { Button } from "@/components/admin/ui";
import { MediaPicker } from "@/components/admin/media-picker";
import { ArticleBody } from "@/components/blog/article-body";
import { useToast } from "@/components/admin/toast";
import { cn } from "@/lib/cn";

const MDEditor = dynamic(() => import("@uiw/react-md-editor").then((mod) => mod.default), {
  ssr: false,
  loading: () => <div className="flex h-[520px] items-center justify-center bg-gray-50 text-caption text-gray-500">Loading editor…</div>,
});

export function countWords(markdown: string): number {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}

/**
 * The article editor: formatting toolbar, Write/Preview tabs, an "Add media"
 * button, and drag-and-drop or paste to upload images, videos and documents
 * straight into the text.
 */
export function ArticleEditor({
  value,
  onChange,
  folder = "blog",
  height = 520,
  placeholder,
  invalid,
}: {
  value: string;
  onChange: (value: string) => void;
  folder?: UploadFolder;
  height?: number;
  placeholder?: string;
  invalid?: boolean;
}) {
  const toast = useToast();
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [dragging, setDragging] = useState(false);

  // Latest value and cursor position, read inside async upload callbacks.
  const valueRef = useRef(value);
  valueRef.current = value;
  const selection = useRef<{ start: number; end: number }>({ start: value.length, end: value.length });

  const rememberSelection = (el: HTMLTextAreaElement) => {
    selection.current = { start: el.selectionStart, end: el.selectionEnd };
  };

  /** Inserts markdown at the cursor, as its own block. */
  const insertAtCursor = (markdown: string) => {
    const current = valueRef.current;
    const { start, end } = selection.current;
    const s = Math.min(start, current.length);
    const e = Math.min(end, current.length);
    const before = current.slice(0, s);
    const after = current.slice(e);
    const block = `${before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : ""}${markdown}\n\n`;
    const next = before + block + after.replace(/^\n+/, "");
    onChange(next);
    selection.current = { start: (before + block).length, end: (before + block).length };
  };

  async function uploadFiles(files: File[]) {
    const usable = files.filter((f) => mediaKindOf(f.type));
    if (!usable.length) {
      toast("error", "Those files can't be added. Use images, videos (MP4, WebM, MOV) or PDF, Word and Excel documents.");
      return;
    }
    for (const file of usable) {
      const token = `![Uploading ${file.name.replace(/[[\]]/g, "")}…]()`;
      insertAtCursor(token);
      setUploadingCount((n) => n + 1);
      try {
        const up = await uploadMedia(file, folder);
        const md = mediaMarkdown({ kind: up.kind, url: up.url, name: up.name, alt: "" });
        onChange(valueRef.current.replace(token, md));
        if (up.kind === "image") toast("success", `Added ${file.name}. Tip: describe the image between the [ ] brackets.`);
      } catch (err) {
        onChange(valueRef.current.replace(`${token}\n\n`, "").replace(token, ""));
        toast("error", err instanceof Error ? err.message : `Couldn't upload ${file.name}.`);
      } finally {
        setUploadingCount((n) => n - 1);
      }
    }
  }

  const words = countWords(value);
  const minutes = Math.max(1, Math.ceil(words / 200));

  return (
    <div className="space-y-2" data-color-mode="light">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-control border border-gray-200 bg-gray-50 p-0.5" role="tablist" aria-label="Editor view">
          {(
            [
              ["write", "Write", PencilLine],
              ["preview", "Preview", Eye],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-label transition-colors",
                tab === key ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
        <Button variant="secondary" size="sm" onClick={() => setPickerOpen(true)}>
          <ImagePlus /> Add image, video or file
        </Button>
      </div>

      {tab === "write" ? (
        <div
          className={cn(
            "relative overflow-hidden rounded-control border",
            invalid ? "border-brand-red" : dragging ? "border-brand-blue ring-2 ring-brand-blue/20" : "border-gray-300"
          )}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes("Files")) {
              e.preventDefault();
              setDragging(true);
            }
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            if (!e.dataTransfer.files.length) return;
            e.preventDefault();
            setDragging(false);
            const target = e.target as HTMLElement;
            if (target instanceof HTMLTextAreaElement) rememberSelection(target);
            uploadFiles(Array.from(e.dataTransfer.files));
          }}
        >
          <MDEditor
            value={value}
            onChange={(val) => onChange(val ?? "")}
            height={height}
            preview="edit"
            visibleDragbar={false}
            textareaProps={{
              placeholder,
              onSelect: (e) => rememberSelection(e.currentTarget),
              onKeyUp: (e) => rememberSelection(e.currentTarget),
              onClick: (e) => rememberSelection(e.currentTarget),
              onPaste: (e) => {
                const files = Array.from(e.clipboardData.files);
                if (!files.length) return;
                e.preventDefault();
                rememberSelection(e.currentTarget);
                uploadFiles(files);
              },
            }}
          />
          {dragging && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-brand-blue/10 text-label font-medium text-brand-blue">
              Drop to upload into the article
            </div>
          )}
        </div>
      ) : (
        <div className="max-h-[720px] overflow-y-auto rounded-control border border-gray-200 bg-white px-6 py-6 md:px-10">
          {value.trim() ? (
            <ArticleBody content={value} />
          ) : (
            <p className="text-body text-gray-500">Nothing to preview yet. Switch to Write and start typing.</p>
          )}
        </div>
      )}

      <div className="flex flex-wrap justify-between gap-2 text-caption text-gray-500">
        <span>
          {words.toLocaleString()} words · about {minutes} min read
          {uploadingCount > 0 && <span className="ml-2 text-brand-blue">Uploading {uploadingCount}…</span>}
        </span>
        <span>Drag files in or paste images straight into the text.</span>
      </div>

      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onInsert={(md) => {
          insertAtCursor(md);
          setTab("write");
        }}
        folder={folder}
      />
    </div>
  );
}
