"use client";

import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES, type UploadFolder } from "@/lib/admin/upload-config";

export type UploadedImage = { url: string; public_id: string };

/** The one way admin screens upload images. Throws an Error with a readable message. */
export async function uploadImage(file: File, folder: UploadFolder): Promise<UploadedImage> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Upload a JPG, PNG, WebP, GIF or AVIF image.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`"${file.name}" is larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`);
  }

  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);

  const res = await fetch("/api/upload", { method: "POST", body });
  const json = await res.json().catch(() => ({}));

  if (!res.ok || !json.url) {
    throw new Error(json.error || "Upload failed. Check your connection and try again.");
  }
  return { url: json.url, public_id: json.public_id };
}
