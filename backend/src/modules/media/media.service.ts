import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";

// Kept deliberately narrow: formats every browser can render, nothing that can
// carry script (no SVG — an uploaded SVG is an XSS vector when served from our
// own origin).
export const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/** Magic-number check — the browser-supplied mimetype is a claim, not a fact. */
function sniffImageType(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buffer.subarray(0, 3).toString("ascii") === "GIF") return "image/gif";
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
    return "image/webp";
  }
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand.startsWith("avif") || brand.startsWith("avis")) return "image/avif";
  }
  return null;
}

export async function storeImage(file: Express.Multer.File, uploadedById: string | null) {
  const sniffed = sniffImageType(file.buffer);
  if (!sniffed || !ALLOWED_IMAGE_TYPES.has(sniffed)) {
    throw new AppError(
      400,
      "UNSUPPORTED_IMAGE",
      "That file isn't a supported image. Use a JPG, PNG, WebP, AVIF or GIF."
    );
  }

  const media = await prisma.media.create({
    data: {
      // Prisma's Bytes maps to Uint8Array; Buffer is one, but its generic
      // ArrayBufferLike doesn't satisfy the stricter declared type.
      data: new Uint8Array(file.buffer),
      // Trust what the bytes say, not what the upload claimed.
      mimeType: sniffed,
      size: file.size,
      originalName: file.originalname ?? null,
      uploadedById,
      archivedAt: null,
    },
    select: { id: true, mimeType: true, size: true },
  });

  // A relative path, not an absolute URL: the backend's host can change
  // (it already has, more than once) without rewriting stored rows. The
  // frontend prefixes its API base when rendering.
  return { id: media.id, path: `/api/media/${media.id}`, mimeType: media.mimeType, size: media.size };
}

export async function getImage(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new AppError(404, "NOT_FOUND", "Image not found");

  const media = await prisma.media.findFirst({
    where: { id, archivedAt: null },
    select: { data: true, mimeType: true },
  });
  if (!media) throw new AppError(404, "NOT_FOUND", "Image not found");

  return { buffer: Buffer.from(media.data), mimeType: media.mimeType };
}
