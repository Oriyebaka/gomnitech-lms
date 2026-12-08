import { api } from "./client";

export interface UploadedImage {
  id: string;
  /** Relative path, e.g. "/api/media/68f3…". Render it through mediaSrc(). */
  path: string;
  mimeType: string;
  size: number;
}

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function uploadImage(file: File) {
  const form = new FormData();
  form.append("file", file);
  return api.upload<UploadedImage>("/api/media", form);
}
