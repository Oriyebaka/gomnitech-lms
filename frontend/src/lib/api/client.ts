import { useAuthStore } from "@/lib/store/auth-store";

// Empty by default: every caller passes an absolute "/api/..." path, so an
// empty base makes these same-origin requests. That is what the deployed setup
// wants — the root vercel.json routes /api/* to the backend service behind the
// one domain, so there is no cross-origin API host to point at (and a Vercel
// service binding could not help here anyway: bindings resolve in server-side
// functions at runtime, while these fetches run in the browser and
// NEXT_PUBLIC_* is inlined at build time).
//
// Set NEXT_PUBLIC_API_URL only for a split-origin setup: local dev with the two
// servers on separate ports (http://localhost:4000), or the plain-VPS path.
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

// Matches the backend's consistent error shape: { error: { code, message, details? } }
// (CLAUDE.md section 5, Backend structure).
async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;
  const token = useAuthStore.getState().token;

  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  return handleResponse<T>(res);
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const payload = await res.json().catch(() => null);
    const error = payload?.error;

    if (res.status === 401) {
      useAuthStore.getState().clear();
    }

    throw new ApiError(
      res.status,
      error?.code ?? "UNKNOWN_ERROR",
      error?.message ?? res.statusText,
      error?.details
    );
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: "DELETE" }),
  /** multipart/form-data upload — no Content-Type header, so fetch computes its own boundary. */
  upload: async <T>(path: string, form: FormData): Promise<T> => {
    const token = useAuthStore.getState().token;
    const res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    return handleResponse<T>(res);
  },
  /** File download (Excel exports) — auth is a header, not a cookie, so a plain <a href> can't carry it. */
  download: async (path: string): Promise<Blob> => {
    const token = useAuthStore.getState().token;
    const res = await fetch(`${API_URL}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) {
      const payload = await res.json().catch(() => null);
      const error = payload?.error;
      throw new ApiError(res.status, error?.code ?? "UNKNOWN_ERROR", error?.message ?? res.statusText, error?.details);
    }
    return res.blob();
  },
};

/** Triggers a browser save-as for a Blob fetched via api.download(). */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
