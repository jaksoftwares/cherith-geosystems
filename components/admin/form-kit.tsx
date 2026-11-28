"use client";

/**
 * Building blocks shared by every admin create/edit form:
 * unsaved-changes guard, sticky save bar, image upload field, markdown editor.
 */
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { uploadImage, type UploadedImage } from "@/lib/admin/upload";
import type { UploadFolder } from "@/lib/admin/upload-config";
import { Button, buttonClass } from "@/components/admin/ui";
import { useToast } from "@/components/admin/toast";
import { cn } from "@/lib/cn";

/* ───────────────────────── Unsaved changes guard ───────────────────────── */

const LEAVE_MESSAGE = "You have unsaved changes. Leave this page without saving?";

/** Warns before closing the tab or following an in-app link while the form has unsaved changes. */
export function useUnsavedChanges(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    // Capture phase on document runs before Next's <Link> handler on the React root.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      if (!window.confirm(LEAVE_MESSAGE)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}

/** Puts field errors returned by a server action onto the matching form fields. */
export function applyFieldErrors<T extends FieldValues>(setError: UseFormSetError<T>, fieldErrors?: Record<string, string>) {
  if (!fieldErrors) return;
  for (const [name, message] of Object.entries(fieldErrors)) {
    setError(name as Path<T>, { type: "server", message });
  }
}

/* ─────────────────────────────── Save bar ─────────────────────────────── */

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/** Sticky bar at the bottom of a form with the save status and the one Save button. */
export function FormFooter({
  isSubmitting,
  isDirty,
  savedAt,
  submitLabel,
  cancelHref,
  disabled,
}: {
  isSubmitting: boolean;
  isDirty: boolean;
  savedAt?: string | null;
  submitLabel: string;
  cancelHref: string;
  disabled?: boolean;
}) {
  useNow(30_000); // keep "Saved x minutes ago" fresh

  let status = "";
  if (isSubmitting) status = "Saving…";
  else if (isDirty) status = "Unsaved changes";
  else if (savedAt) status = `Saved ${formatDistanceToNow(new Date(savedAt), { addSuffix: true })}`;

  return (
    <div className="sticky bottom-0 z-30 -mx-4 mt-6 border-t border-gray-200 bg-white/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
      <div className="flex items-center justify-between gap-3">
        <p className={cn("text-caption", isDirty && !isSubmitting ? "text-amber-700" : "text-gray-500")} aria-live="polite">
          {status}
        </p>
        <div className="flex items-center gap-2">
          <Link href={cancelHref} className={buttonClass("secondary")}>
            {isDirty ? "Cancel" : "Back"}
          </Link>
          <Button type="submit" disabled={isSubmitting || disabled}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────── Image field ───────────────────────────── */

/** Uploads on selection and reports the hosted URL. Preview uses a plain <img> so any stored URL works. */
export function ImageField({
  value,
  onChange,
  folder,
  aspect = "aspect-video",
  allowRemove = false,
  invalid,
  className,
}: {
  value: string;
  onChange: (image: UploadedImage | null) => void;
  folder: UploadFolder;
  aspect?: string;
  allowRemove?: boolean;
  invalid?: boolean;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      onChange(await uploadImage(file, folder));
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div
        className={cn(
          "relative overflow-hidden rounded-control border bg-gray-50",
          aspect,
          invalid ? "border-brand-red" : "border-gray-200",
          !value && "border-dashed"
        )}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-1 text-caption text-gray-500 hover:bg-gray-100"
          >
            <ImagePlus className="h-5 w-5 text-gray-400" />
            Upload image
          </button>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Loader2 className="h-5 w-5 animate-spin text-brand-blue" />
          </div>
        )}
      </div>
      {value && (
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
            <ImagePlus /> Replace
          </Button>
          {allowRemove && (
            <Button variant="ghost" size="sm" onClick={() => onChange(null)} disabled={uploading}>
              <Trash2 /> Remove
            </Button>
          )}
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  );
}

/* ──────────────────────────── Markdown field ──────────────────────────── */

const MDEditor = dynamic(() => import("@uiw/react-md-editor").then((mod) => mod.default), {
  ssr: false,
  loading: () => <div className="flex h-[400px] items-center justify-center rounded-control bg-gray-50 text-caption text-gray-500">Loading editor…</div>,
});

export function MarkdownField({
  value,
  onChange,
  height = 420,
  placeholder,
  imageFolder,
  invalid,
}: {
  value: string;
  onChange: (value: string) => void;
  height?: number;
  placeholder?: string;
  /** When set, shows an "Insert image" button that uploads and appends the image. */
  imageFolder?: UploadFolder;
  invalid?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  async function insertImage(file: File | undefined) {
    if (!file || !imageFolder) return;
    setUploading(true);
    try {
      const { url } = await uploadImage(file, imageFolder);
      onChange(`${value.trimEnd()}\n\n![](${url})\n`);
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2" data-color-mode="light">
      {imageFolder && (
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
            {uploading ? "Uploading…" : "Insert image"}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={(e) => insertImage(e.target.files?.[0])}
          />
        </div>
      )}
      <div className={cn("overflow-hidden rounded-control border", invalid ? "border-brand-red" : "border-gray-300")}>
        <MDEditor
          value={value}
          onChange={(val) => onChange(val ?? "")}
          height={height}
          preview="edit"
          textareaProps={{ placeholder }}
        />
      </div>
    </div>
  );
}
