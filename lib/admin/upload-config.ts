/** Cloudinary folders (under "cherith/") that admin uploads may target. */
export const UPLOAD_FOLDERS = ["services", "projects", "blog", "team", "partners", "testimonials", "misc"] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
