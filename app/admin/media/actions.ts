"use server";

import cloudinary, { MEDIA_ROOT } from "@/lib/cloudinary-server";
import { getAdmin, NOT_AUTHORISED } from "@/lib/auth/require-admin";
import type { MediaKind } from "@/lib/admin/upload-config";
import type { ActionResult } from "@/lib/admin/schemas";

export type MediaItem = {
  public_id: string;
  url: string;
  kind: MediaKind;
  name: string;
  format: string;
  bytes: number;
  width?: number;
  height?: number;
  created_at: string;
  /** A still image to show in the grid (video frame or the image itself). */
  thumbnail: string | null;
};

const RESOURCE_TYPE: Record<MediaKind, "image" | "video" | "raw"> = { image: "image", video: "video", document: "raw" };

function toKind(resourceType: string): MediaKind {
  return resourceType === "video" ? "video" : resourceType === "raw" ? "document" : "image";
}

/** Small, fast thumbnail URL using Cloudinary transformations. */
function thumbnailFor(kind: MediaKind, url: string): string | null {
  if (kind === "document") return null;
  const withTransform = url.replace("/upload/", "/upload/c_fill,w_400,h_300,q_auto,f_auto/");
  return kind === "video" ? withTransform.replace(/\.[a-z0-9]+$/i, ".jpg") : withTransform;
}

type SearchResource = {
  public_id: string;
  secure_url: string;
  resource_type: string;
  format?: string;
  bytes: number;
  width?: number;
  height?: number;
  created_at: string;
  filename?: string;
};

export async function listMedia(input: {
  kind?: MediaKind | "all";
  cursor?: string | null;
}): Promise<ActionResult<{ items: MediaItem[]; nextCursor: string | null }>> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  // Older uploads went to "cherith_blogs", so include it too.
  let expression = `(folder:${MEDIA_ROOT}/* OR folder:cherith_blogs)`;
  if (input.kind && input.kind !== "all") expression += ` AND resource_type:${RESOURCE_TYPE[input.kind]}`;

  try {
    let search = cloudinary.search.expression(expression).sort_by("created_at", "desc").max_results(40);
    if (input.cursor) search = search.next_cursor(input.cursor);
    const result = (await search.execute()) as { resources: SearchResource[]; next_cursor?: string };

    const items = result.resources.map((r) => {
      const kind = toKind(r.resource_type);
      return {
        public_id: r.public_id,
        url: r.secure_url,
        kind,
        name: r.filename ?? r.public_id.split("/").pop() ?? r.public_id,
        format: r.format ?? r.secure_url.split(".").pop() ?? "",
        bytes: r.bytes,
        width: r.width,
        height: r.height,
        created_at: r.created_at,
        thumbnail: thumbnailFor(kind, r.secure_url),
      };
    });
    return { ok: true, data: { items, nextCursor: result.next_cursor ?? null } };
  } catch (err) {
    console.error("Media search failed:", err);
    const message = (err as { error?: { message?: string } })?.error?.message;
    return { ok: false, error: message ?? "Couldn't load the media library." };
  }
}

export async function deleteMedia(publicId: string, kind: MediaKind): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };
  if (!publicId.startsWith(`${MEDIA_ROOT}/`) && !publicId.startsWith("cherith_blogs/")) {
    return { ok: false, error: "Only files uploaded from this admin can be deleted here." };
  }

  try {
    const res = (await cloudinary.uploader.destroy(publicId, { resource_type: RESOURCE_TYPE[kind], invalidate: true })) as { result?: string };
    if (res.result !== "ok" && res.result !== "not found") return { ok: false, error: `Cloudinary said: ${res.result}` };
    return { ok: true, data: undefined };
  } catch (err) {
    console.error("Media delete failed:", err);
    return { ok: false, error: "Couldn't delete the file." };
  }
}
