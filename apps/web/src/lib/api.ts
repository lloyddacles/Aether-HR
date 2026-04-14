/** Public API origin (browser). Set NEXT_PUBLIC_API_URL if the API is not on localhost:4000. */
export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

const TENANT_KEY = 'hrexp_tenant_slug';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly rawBody?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isUnauthorized() {
    return this.status === 401;
  }
}

function parseErrorMessage(text: string, fallback: string): string {
  if (!text.trim()) return fallback;
  try {
    const j = JSON.parse(text) as { message?: string | string[]; error?: string };
    if (Array.isArray(j.message)) return j.message.join(' ');
    if (typeof j.message === 'string') return j.message;
    if (typeof j.error === 'string') return j.error;
  } catch {
    /* plain text */
  }
  return text.length > 280 ? `${text.slice(0, 280)}…` : text;
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('hrexp_token');
}

export function setToken(token: string) {
  window.localStorage.setItem('hrexp_token', token);
}

export function clearToken() {
  window.localStorage.removeItem('hrexp_token');
  window.localStorage.removeItem(TENANT_KEY);
}

export function setTenantSlug(slug: string) {
  window.localStorage.setItem(TENANT_KEY, slug);
}

export function getTenantSlug(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TENANT_KEY);
}

function networkHint(): string {
  return `Cannot reach the API at ${API_BASE}. Start the backend in another terminal: cd apps/api && USE_PGLITE=true npm run start:dev`;
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const url = `${API_BASE}${path}`;
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers as Record<string, string>),
      },
    });
  } catch (e) {
    // Safari often reports "Load failed"; Chrome uses "Failed to fetch" when nothing is listening.
    const detail = e instanceof Error ? e.message : String(e);
    throw new Error(`${networkHint()} (${detail})`);
  }
  if (!res.ok) {
    const text = await res.text();
    const message = parseErrorMessage(text, res.statusText);
    throw new ApiError(message, res.status, text);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
