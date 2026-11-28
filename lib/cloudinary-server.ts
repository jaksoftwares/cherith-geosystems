import { v2 as cloudinary } from "cloudinary";

/**
 * The one server-side Cloudinary client. Uses the API secret, so import it
 * only from server code (route handlers and server actions).
 */
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/** Every admin upload lives under this Cloudinary folder. */
export const MEDIA_ROOT = "cherith";

export default cloudinary;
