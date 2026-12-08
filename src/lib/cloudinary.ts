import { v2 as cloudinary } from "cloudinary";
import { getEnv } from "./env";

export function isCloudinaryConfigured(): boolean {
  const env = getEnv();
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
  );
}

export function getCloudinaryClient() {
  const env = getEnv();
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export const ALLOWED_IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp", "avif"] as const;
export const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export function isTrustedCloudinaryUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "res.cloudinary.com" &&
      /\.(jpg|jpeg|png|webp|avif)(\?.*)?$/i.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

/**
 * Generates a short-lived signed upload signature for authenticated Admin uploads
 * restricted to approved image formats.
 */
export function createSignedUploadParams(folder = "voltgear/products") {
  const env = getEnv();
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary environment variables are not configured.");
  }

  const client = getCloudinaryClient();
  const timestamp = Math.round(Date.now() / 1000);
  const allowedFormats = ALLOWED_IMAGE_FORMATS.join(",");
  const signature = client.utils.api_sign_request(
    { timestamp, folder, allowed_formats: allowedFormats },
    env.CLOUDINARY_API_SECRET
  );

  return {
    timestamp,
    signature,
    folder,
    allowedFormats,
    maxFileSizeBytes: MAX_IMAGE_FILE_BYTES,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
  };
}
