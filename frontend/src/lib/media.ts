const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

/**
 * Resolves a stored image reference to something the browser can load.
 *
 * Two kinds of value live in Training.coverImage:
 *  - "/api/media/<id>" — uploaded through the admin, served by the backend,
 *    which is a different origin, so it needs the API base prefixed.
 *  - "/assets/images/trainings/x.jpg" — the original seeded paths, served
 *    from the frontend's own public folder. Left untouched.
 *
 * Uploads store the relative form so the records survive the backend moving
 * host (it already has, more than once).
 */
export function mediaSrc(path: string): string {
  if (path.startsWith("/api/")) return `${API_URL}${path}`;
  return path;
}
