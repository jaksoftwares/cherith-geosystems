import { NextResponse } from "next/server";
import cloudinary, { MEDIA_ROOT } from "@/lib/cloudinary-server";
import { getAdmin } from "@/lib/auth/require-admin";
import { UPLOAD_FOLDERS, type UploadFolder } from "@/lib/admin/upload-config";

/**
 * Returns a short-lived signature so the admin's browser can upload straight
 * to Cloudinary. Files never pass through this server, which avoids the
 * hosting platform's request-size limit and makes large videos possible.
 * Admins only.
 */
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Not authorised" }, { status: 401 });

  const secret = process.env.CLOUDINARY_API_SECRET;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!secret || !apiKey || !cloudName) {
    return NextResponse.json({ error: "Uploads aren't configured on the server." }, { status: 500 });
  }

  const body = await request.json().catch(() => ({}));
  const requested = String(body.folder ?? "");
  const folderName: UploadFolder = (UPLOAD_FOLDERS as readonly string[]).includes(requested) ? (requested as UploadFolder) : "misc";
  const folder = `${MEDIA_ROOT}/${folderName}`;
  const timestamp = Math.round(Date.now() / 1000);

  // Only these parameters are signed; the browser must send exactly them.
  const signature = cloudinary.utils.api_sign_request({ folder, timestamp }, secret);

  return NextResponse.json({ cloudName, apiKey, timestamp, folder, signature });
}
