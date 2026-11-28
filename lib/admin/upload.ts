"use client";

import { MEDIA_RULES, mediaKindOf, type MediaKind, type UploadFolder } from "@/lib/admin/upload-config";

export type UploadedImage = { url: string; public_id: string };

export type UploadedMedia = UploadedImage & {
  kind: MediaKind;
  name: string;
  bytes: number;
  width?: number;
  height?: number;
};

/**
 * The one way admin screens upload files. The server signs the request and the
 * browser sends the file straight to Cloudinary. Throws an Error with a
 * readable message. `onProgress` receives 0–100.
 */
export async function uploadMedia(
  file: File,
  folder: UploadFolder,
  options: { allow?: MediaKind[]; onProgress?: (percent: number) => void } = {}
): Promise<UploadedMedia> {
  const kind = mediaKindOf(file.type);
  const allowed = options.allow ?? (["image", "video", "document"] as MediaKind[]);
  if (!kind || !allowed.includes(kind)) {
    throw new Error(`"${file.name}" isn't a supported file. Use ${allowed.map((k) => MEDIA_RULES[k].label).join("; ")}.`);
  }
  const rule = MEDIA_RULES[kind];
  if (file.size > rule.maxBytes) {
    throw new Error(`"${file.name}" is too large. ${rule.label}.`);
  }

  const signRes = await fetch("/api/upload/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder }),
  });
  const sign = await signRes.json().catch(() => ({}));
  if (!signRes.ok || !sign.signature) {
    throw new Error(sign.error || "Couldn't start the upload. Are you still signed in?");
  }

  const body = new FormData();
  body.append("file", file);
  body.append("api_key", sign.apiKey);
  body.append("timestamp", String(sign.timestamp));
  body.append("folder", sign.folder);
  body.append("signature", sign.signature);

  // XMLHttpRequest rather than fetch, so we can report upload progress.
  const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${sign.cloudName}/${rule.resourceType}/upload`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) options.onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let json: Record<string, unknown> = {};
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300 && json.secure_url) resolve(json);
      else reject(new Error((json.error as { message?: string })?.message || `Upload of "${file.name}" failed.`));
    };
    xhr.onerror = () => reject(new Error(`Upload of "${file.name}" failed. Check your connection.`));
    xhr.send(body);
  });

  return {
    url: result.secure_url as string,
    public_id: result.public_id as string,
    kind,
    name: file.name,
    bytes: (result.bytes as number) ?? file.size,
    width: result.width as number | undefined,
    height: result.height as number | undefined,
  };
}

/** Image-only upload used by cover and gallery fields. */
export async function uploadImage(file: File, folder: UploadFolder): Promise<UploadedImage> {
  const { url, public_id } = await uploadMedia(file, folder, { allow: ["image"] });
  return { url, public_id };
}

/** Markdown for a piece of media, as understood by the blog renderer (components/blog/article-body.tsx). */
export function mediaMarkdown(media: { kind: MediaKind; url: string; name?: string; alt?: string; caption?: string }): string {
  const alt = (media.alt ?? "").replace(/[[\]]/g, "");
  const title = media.caption ? ` "${media.caption.replace(/"/g, "'")}"` : "";
  switch (media.kind) {
    case "image":
    case "video":
      // Videos use image syntax; the renderer shows a player for video URLs.
      return `![${alt}](${media.url}${title})`;
    case "document":
      return `[Download ${media.name ?? "document"}](${media.url})`;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
