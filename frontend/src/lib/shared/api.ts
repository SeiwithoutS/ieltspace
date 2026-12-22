/// <reference types="vite/client" />
import { getAccessToken, getAuthUser, isSigningOut, recheckAuthProfile, refresh } from '../auth/auth';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const base = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/$/, '');
export const apiUrl = (path: string) => base + (path.startsWith('/') ? path : '/' + path);

function isTokenExpiringSoon(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (!payload.exp) return false;
    // Làm mới nếu còn dưới 60 giây hoặc đã hết hạn
    return payload.exp * 1000 - Date.now() < 60_000;
  } catch {
    return false;
  }
}

export type ApiFetchOptions = {
  method?: string;
  auth?: boolean;
  json?: unknown;
  body?: BodyInit | null;
  headers?: Record<string, string>;
  /** fetch keepalive: yêu cầu còn được gửi khi trang đang đóng (body tối đa khoảng 64 KB). */
  keepalive?: boolean;
  /** Gọi khi phản hồi thành công, kèm header Date (null nếu trình duyệt không cho đọc) và mốc gửi/nhận. */
  onResponse?: (info: {
    date: string | null;
    sentAt: number;
    receivedAt: number;
  }) => void;
};

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {},
  retried = false
): Promise<T> {
  const method = options.method || 'GET';
  const authenticated = options.auth !== false;
  const headers: Record<string, string> = { ...options.headers };

  const owner = authenticated ? getAuthUser()?.id : undefined;
  const sameSession = () => !!owner && owner === getAuthUser()?.id && !isSigningOut();
  let token = authenticated ? getAccessToken() : '';
  if (token && isTokenExpiringSoon(token) && !retried) {
    try {
      await refresh();
    } catch (error) {
      if (!sameSession()) throw error;
    }
    if (!sameSession()) throw new ApiError(401, 'SESSION_CHANGED', 'Phiên đăng nhập đã thay đổi.');
    token = getAccessToken();
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let body = options.body;
  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.json);
  }

  const url = apiUrl(path);

  let res: Response;
  const sentAt = Date.now();
  try {
    res = await fetch(url, {
      method,
      headers,
      body,
      credentials: authenticated ? 'include' : 'omit',
      ...(options.keepalive ? { keepalive: true } : {}),
    });
  } catch (_netErr) {
    throw new ApiError(0, 'NETWORK_ERROR', 'Không thể kết nối. Vui lòng thử lại.');
  }

  if (res.status === 401 && !retried && sameSession()) {
    const renewed = token !== getAccessToken() || await refresh().then(() => true, () => false);
    if (renewed && sameSession() && getAccessToken()) {
      return apiFetch<T>(path, options, true);
    }
  }

  if (res.status === 204) {
    return null as T;
  }

  let data: { code?: string; message?: string; details?: unknown } | null = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const code = data?.code || 'API_ERROR';
    if (authenticated && res.status === 403 &&
      (code === 'ACCOUNT_UNAVAILABLE' || code === 'PROFILE_NOT_FOUND' || code === 'FORBIDDEN')) {
      void recheckAuthProfile();
    }
    const message = data?.message || 'Lỗi từ máy chủ. Vui lòng thử lại.';
    const details = data?.details;
    throw new ApiError(res.status, code, message, details);
  }

  options.onResponse?.({
    date: res.headers.get('date'),
    sentAt,
    receivedAt: Date.now(),
  });
  return data as T;
}

