// Browser-side calls to the admin API. Same-origin /api (Vercel rewrite in
// production, Vite proxy in dev), so the httpOnly session cookie is sent
// automatically. State-changing calls carry the session's CSRF token.
import { redirect } from "react-router";

export type AdminSession = { admin: { email: string }; csrfToken: string };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Per-field messages keyed by path, e.g. "metrics.0.source". */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

// Kept in memory only; refetched with the session after a reload.
let csrfToken: string | null = null;

const WAKING =
  "The server is starting up (it sleeps when idle). Try again in a minute.";

export async function apiRequest<T>(
  path: string,
  { method = "GET", body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = { accept: "application/json" };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (method !== "GET" && csrfToken) headers["x-csrf-token"] = csrfToken;

  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection.");
  }

  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => null)) as {
    error?: string;
    fields?: Record<string, string>;
  } | null;
  if (!res.ok) {
    const message =
      res.status >= 502 && res.status <= 504
        ? WAKING
        : (data?.error ?? `Request failed (${res.status})`);
    throw new ApiError(res.status, message, data?.fields);
  }
  return data as T;
}

/** The current session, or null when signed out. */
export async function getSession() {
  try {
    const session = await apiRequest<AdminSession>("/auth/session");
    csrfToken = session.csrfToken;
    return session;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      csrfToken = null;
      return null;
    }
    throw err;
  }
}

export async function login(email: string, password: string) {
  const session = await apiRequest<AdminSession>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  csrfToken = session.csrfToken;
  return session;
}

export async function logout() {
  try {
    await apiRequest("/auth/logout", { method: "POST" });
  } catch (err) {
    // Already signed out is fine.
    if (!(err instanceof ApiError && err.status === 401)) throw err;
  } finally {
    csrfToken = null;
  }
}

/** Only admin paths on this site, so ?next= can't send you elsewhere. */
export function safeNext(next: string | null) {
  return next && /^\/admin(?:[/?#]|$)/.test(next) ? next : "/admin";
}

/** For admin clientLoaders: the session, or a redirect to the login page. */
export async function requireSession(request: Request) {
  const session = await getSession();
  if (session) return session;
  const url = new URL(request.url);
  const next = url.pathname + url.search;
  throw redirect(`/admin/login?next=${encodeURIComponent(next)}`);
}
