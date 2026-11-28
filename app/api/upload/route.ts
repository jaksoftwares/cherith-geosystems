import { NextResponse } from "next/server";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { getAdmin } from "@/lib/auth/require-admin";
import { UPLOAD_FOLDERS, MAX_UPLOAD_BYTES, ALLOWED_IMAGE_TYPES, type UploadFolder } from "@/lib/admin/upload-config";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(request: Request) {
  // Admin only: without this anyone could upload to the company's Cloudinary account.
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderParam = String(formData.get("folder") ?? "");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return NextResponse.json({ error: "Upload a JPG, PNG, WebP, GIF or AVIF image" }, { status: 415 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: `Images must be ${MAX_UPLOAD_BYTES / 1024 / 1024} MB or smaller` }, { status: 413 });
    }

    const folder: UploadFolder = (UPLOAD_FOLDERS as readonly string[]).includes(folderParam)
      ? (folderParam as UploadFolder)
      : "misc";

    const buffer = Buffer.from(await file.arrayBuffer());

    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: `cherith/${folder}`, resource_type: "image" }, (error, res) => {
          if (error || !res) reject(error ?? new Error("Empty upload response"));
          else resolve(res);
        })
        .end(buffer);
    });

    return NextResponse.json({
      success: true,
      url: result.secure_url,
      public_id: result.public_id,
    });
  } catch (error) {
    console.error("Upload Error:", error);
    return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
  }
}
