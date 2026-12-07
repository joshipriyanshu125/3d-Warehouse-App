import type {
  AppNotification,
  AuthSession,
  InventoryResponse,
  Overview,
  SearchResult,
  ShipmentsResponse,
  Site,
  User,
} from '@/types';

/** Normalizes an env URL by trimming whitespace, surrounding quotes, and trailing slashes. */
export function normalizeUrl(raw?: string): string {
  return (raw ?? '').trim().replace(/^(['"])(.*)\1$/, '$2').trim().replace(/\/+$/, '');
}

const rawApiUrl = normalizeUrl(import.meta.env.VITE_API_URL as string | undefined);
const API_BASE = rawApiUrl ? (rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`) : '/api';
export const BACKEND_ORIGIN = rawApiUrl ? rawApiUrl.replace(/\/api$/, '') : '';

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export class ApiError extends Error {
  status: number;
  issues?: { path: string; message: string }[];

  constructor(message: string, status: number, issues?: { path: string; message: string }[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.issues = issues;
  }
}

function notifySessionExpired() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('waretrack:session-expired'));
  }
}

async function readBody(response: Response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

let refreshPromise: Promise<AuthSession | null> | null = null;

async function performRefresh(): Promise<AuthSession | null> {
  try {
    const response = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!response.ok) return null;
    const data = (await response.json()) as AuthSession;
    accessToken = data.accessToken;
    return data;
  } catch {
    return null;
  }
}

function refreshSession(): Promise<AuthSession | null> {
  // Multiple parallel requests can hit an expired access token at once. Share one
  // refresh call so the rotating refresh cookie is only consumed a single time.
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

const NO_REFRESH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && retry && !NO_REFRESH_PATHS.some((p) => path.startsWith(p))) {
    const session = await refreshSession();
    if (session) {
      return request<T>(path, init, false);
    }
    accessToken = null;
    notifySessionExpired();
  }

  const data = await readBody(response);
  if (!response.ok) {
    throw new ApiError(data?.message || 'Something went wrong.', response.status, data?.issues);
  }
  return data as T;
}

function query(params: Record<string, string | number | boolean | undefined | null>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const string = search.toString();
  return string ? `?${string}` : '';
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<AuthSession>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    register: (input: { name: string; email: string; password: string; title?: string }) =>
      request<AuthSession>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    refresh: refreshSession,
    logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),
    me: () => request<{ user: User }>('/auth/me'),
    updateMe: (input: { name?: string; title?: string; avatarColor?: string }) =>
      request<{ user: User }>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    changePassword: (input: { currentPassword: string; newPassword: string }) =>
      request<AuthSession>('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
  },
  sites: {
    list: () => request<{ sites: Site[] }>('/sites'),
    overview: (siteId: string) => request<Overview>(`/sites/${siteId}/overview`),
  },
  inventory: {
    list: (siteId: string, params?: { q?: string; category?: string; lowStock?: boolean }) =>
      request<InventoryResponse>(
        `/inventory${query({ siteId, ...params })}`
      ),
    update: (id: string, input: { quantity?: number; reorderPoint?: number }) =>
      request<{ item: unknown }>(`/inventory/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
  },
  shipments: {
    list: (siteId: string, params?: { status?: string; q?: string }) =>
      request<ShipmentsResponse>(`/shipments${query({ siteId, ...params })}`),
  },
  search: (q: string, siteId?: string) =>
    request<{ results: SearchResult[] }>(`/search${query({ q, siteId })}`),
  notifications: {
    list: (siteId?: string) =>
      request<{ notifications: AppNotification[]; unread: number }>(
        `/notifications${query({ siteId })}`
      ),
    markAllRead: (siteId?: string) =>
      request<{ message: string }>(`/notifications/read-all${query({ siteId })}`, {
        method: 'POST',
      }),
    markRead: (id: string) =>
      request<{ notification: AppNotification }>(`/notifications/${id}/read`, {
        method: 'PATCH',
      }),
  },
  activity: (siteId: string, limit = 20) =>
    request<{ activity: unknown[] }>(`/activity${query({ siteId, limit })}`),
  health: () => request<{ status: string }>('/health'),
};

export { API_BASE };
