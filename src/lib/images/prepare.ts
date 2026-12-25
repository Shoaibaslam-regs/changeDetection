import "server-only";
import { createHash } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import sharp, { type OutputInfo } from "sharp";
import { settings } from "@/config/settings";
import { AppError } from "@/lib/errors";

export interface CheckedImage {
  /** Hash of the visible pixels, so renaming a file or editing its metadata changes nothing. */
  pixelHash: string;
  width: number;
  height: number;
  data: Buffer;
}

/** Checks the real file type (not the extension) and reads the pixels. */
export async function checkImage(data: Buffer, label: string): Promise<CheckedImage> {
  const type = await fileTypeFromBuffer(data);
  if (!type || !(settings.images.acceptedTypes as readonly string[]).includes(type.mime)) {
    throw new AppError(
      "UNSUPPORTED_TYPE",
      `The ${label} file is not a JPG, PNG or WebP image.`,
      415,
    );
  }

  let pixels: { data: Buffer; info: OutputInfo };
  try {
    pixels = await sharp(data, { limitInputPixels: settings.images.maxPixels })
      .autoOrient()
      .toColourspace("srgb")
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new AppError(
      "UNREADABLE_IMAGE",
      `The ${label} image is damaged or has too many pixels to open.`,
      422,
    );
  }

  const { width, height } = pixels.info;
  if (Math.min(width, height) < settings.images.minEdge) {
    throw new AppError(
      "IMAGE_TOO_SMALL",
      `The ${label} image is too small. Each side must be at least ${settings.images.minEdge} pixels.`,
      422,
    );
  }

  const pixelHash = createHash("sha256")
    .update(`${width}x${height}:`)
    .update(pixels.data)
    .digest("hex");
  return { pixelHash, width, height, data };
}

/**
 * Makes the two copies for the AI. Both get the "after" image's shape, matching how the
 * page overlays them. sharp drops EXIF and other metadata when it writes the new files.
 */
export async function prepareForAi(before: CheckedImage, after: CheckedImage) {
  const scale = Math.min(1, settings.images.aiMaxEdge / Math.max(after.width, after.height));
  const width = Math.max(1, Math.round(after.width * scale));
  const height = Math.max(1, Math.round(after.height * scale));
  const convert = (image: CheckedImage) =>
    sharp(image.data, { limitInputPixels: settings.images.maxPixels })
      .autoOrient()
      .resize(width, height, { fit: "fill" })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 88 })
      .toBuffer();
  const [b, a] = await Promise.all([convert(before), convert(after)]);
  return { before: b, after: a, mimeType: "image/jpeg" as const };
}
