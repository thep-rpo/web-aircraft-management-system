import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'jwt_token';
export const USER_STORAGE_KEY = 'auth_user';

export type UnauthorizedReason = 'session_expired';

export interface UnauthorizedEventDetail {
  reason: UnauthorizedReason;
}

interface ApiErrorPayload {
  errorCode?: string;
  message?: string;
  details?: Record<string, string>;
}

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (!payload.exp) return false;
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

function clearAuthStorage(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

function dispatchUnauthorized(reason: UnauthorizedReason = 'session_expired'): void {
  window.dispatchEvent(
    new CustomEvent<UnauthorizedEventDetail>('auth:unauthorized', {
      detail: { reason },
    })
  );
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    if (isTokenExpired(token)) {
      clearAuthStorage();
      dispatchUnauthorized('session_expired');
    } else {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url: string = error?.config?.url ?? '';
    const isLoginRequest = url.includes('/auth/login');
    const isLogoutRequest = url.includes('/auth/logout');

    // Clear storage on any server-side 401 outside /auth/login (covers revoked
    // or idle-expired sessions even when the JWT itself has not expired locally).
    if (status === 401) {
      if (isLogoutRequest) {
        // Let AuthContext.logout() handle the logout reason without overwriting it.
        clearAuthStorage();
      } else if (!isLoginRequest) {
        clearAuthStorage();
        dispatchUnauthorized('session_expired');
      }
    }

    return Promise.reject(error);
  }
);

export function extractApiErrorMessage(err: unknown, fallback: string): string {
  if (!axios.isAxiosError(err)) {
    return fallback;
  }

  const status = err.response?.status;
  const data = err.response?.data as ApiErrorPayload | undefined;

  if (status === 503 || data?.errorCode === 'DATABASE_ERROR') {
    return 'Αδυναμία σύνδεσης με τη βάση δεδομένων. Δοκιμάστε ξανά σε λίγο.';
  }

  if (data?.details && typeof data.details === 'object') {
    const detailMessages = Object.values(data.details).filter(
      (msg): msg is string => typeof msg === 'string' && msg.trim().length > 0
    );
    if (detailMessages.length > 0) {
      return detailMessages.join(' ');
    }
  }

  if (typeof data?.message === 'string' && data.message.trim().length > 0) {
    return data.message;
  }

  if (status === 401) {
    return 'The session has expired or you are not connected. Connect again.';
  }
  if (status === 403) {
    return 'You do not have authority for execution of this act.';
  }
  if (status === 423) {
    return 'The account is locked temporarily.';
  }

  return fallback;
}

export default api;