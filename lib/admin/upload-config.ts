/** Cloudinary folders (under "cherith/") that admin uploads may target. */
export const UPLOAD_FOLDERS = ["services", "projects", "blog", "team", "partners", "testimonials", "media", "misc"] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export type MediaKind = "image" | "video" | "document";

/** What each kind of media accepts. Sizes match Cloudinary's free-plan limits. */
export const MEDIA_RULES: Record<MediaKind, { types: string[]; maxBytes: number; label: string; resourceType: "image" | "video" | "raw" }> = {
  image: {
    types: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"],
    maxBytes: 10 * 1024 * 1024,
    label: "JPG, PNG, WebP, GIF or AVIF, up to 10 MB",
    resourceType: "image",
  },
  video: {
    types: ["video/mp4", "video/webm", "video/quicktime"],
    maxBytes: 100 * 1024 * 1024,
    label: "MP4, WebM or MOV, up to 100 MB",
    resourceType: "video",
  },
  document: {
    types: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
    maxBytes: 10 * 1024 * 1024,
    label: "PDF, Word or Excel, up to 10 MB",
    resourceType: "raw",
  },
};

export function mediaKindOf(mimeType: string): MediaKind | null {
  for (const [kind, rule] of Object.entries(MEDIA_RULES) as [MediaKind, (typeof MEDIA_RULES)[MediaKind]][]) {
    if (rule.types.includes(mimeType)) return kind;
  }
  return null;
}

/** All accepted MIME types, for <input accept>. */
export const ACCEPT_ALL_MEDIA = Object.values(MEDIA_RULES)
  .flatMap((r) => r.types)
  .join(",");
export const ACCEPT_IMAGES = MEDIA_RULES.image.types.join(",");

/** Kept for existing imports. */
export const MAX_UPLOAD_BYTES = MEDIA_RULES.image.maxBytes;
export const ALLOWED_IMAGE_TYPES = MEDIA_RULES.image.types;
