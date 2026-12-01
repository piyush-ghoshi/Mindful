import type { ApiError } from '../types';
import { auth } from '../config/firebase';
import { dispatchGlobalToast } from '../context/ToastContext';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
const API_TIMEOUT = parseInt(import.meta.env.VITE_API_TIMEOUT || '30000', 10);

/** Token cache — bound to active user UID to prevent cross-account token bleeding */
let _cachedToken: string | null = null;
let _cachedUserUid: string | null = null;
let _tokenPromise: Promise<string | null> | null = null;

/** Called by AuthContext whenever the user logs in or token refreshes */
export function setAuthToken(token: string | null, uid?: string | null): void {
  _cachedToken = token;
  _cachedUserUid = uid ?? auth.currentUser?.uid ?? null;
  if (token) {
    localStorage.setItem('firebase_id_token', token);
  } else {
    _cachedUserUid = null;
    localStorage.removeItem('firebase_id_token');
  }
}

/** Explicitly purges all cached credentials upon user sign-out or account switch */
export function clearAuthToken(): void {
  _cachedToken = null;
  _cachedUserUid = null;
  _tokenPromise = null;
  localStorage.removeItem('firebase_id_token');
}

async function getFreshToken(): Promise<string | null> {
  const currentFbUser = auth.currentUser;
  if (!currentFbUser) {
    _cachedToken = null;
    _cachedUserUid = null;
    localStorage.removeItem('firebase_id_token');
    return null;
  }

  // If valid token is cached for the CURRENT authenticated user, use it
  if (_cachedToken && _cachedUserUid === currentFbUser.uid) {
    return _cachedToken;
  }

  if (!_tokenPromise) {
    _tokenPromise = (async () => {
      try {
        await auth.authStateReady();
        const activeUser = auth.currentUser;
        if (activeUser) {
          const token = await activeUser.getIdToken(false);
          _cachedToken = token;
          _cachedUserUid = activeUser.uid;
          localStorage.setItem('firebase_id_token', token);
          return token;
        }
      } catch { /* fall through */ }
      finally { _tokenPromise = null; }
      return null;
    })();
  }

  return _tokenPromise;
}

async function buildHeaders(contentType = 'application/json'): Promise<HeadersInit> {
  const headers: HeadersInit = { 'Content-Type': contentType };
  const token = await getFreshToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const currentUser = auth.currentUser;
    if (currentUser) {
      const role = localStorage.getItem(`mindful_role_${currentUser.uid}`) ?? 'STUDENT';
      headers['X-User-Role'] = role;
    }
  } catch { /* ignore */ }

  return headers;
}

/**
 * Maps technical HTTP status codes and exceptions to human-centered, mindful messages.
 */
export function mapHttpErrorToHumanMessage(status: number, serverMsg?: string): string {
  if (serverMsg && !serverMsg.toLowerCase().includes('internal server error') && !serverMsg.toLowerCase().includes('nullpointer')) {
    return serverMsg;
  }
  switch (status) {
    case 401:
      return 'Your session has gently expired. Please sign in again to continue.';
    case 403:
      return "You do not currently have permission to access this section.";
    case 404:
      return "We could not find the information you were looking for.";
    case 429:
      return 'Take a gentle pause. Mindful has received multiple requests from your device — please try again in a few moments.';
    case 500:
    case 502:
    case 503:
    case 504:
      return "We could not reach the wellness server right now. Take a deep breath and try again in a moment.";
    default:
      return 'An unexpected moment occurred. Please try again shortly.';
  }
}

export class ApiClient {
  private static instance: ApiClient;
  private constructor() {}

  static getInstance(): ApiClient {
    if (!ApiClient.instance) ApiClient.instance = new ApiClient();
    return ApiClient.instance;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (response.status === 204 || response.status === 205) {
      return null as unknown as T;
    }

    if (!response.ok) {
      let serverMsg = response.statusText;
      let details: Record<string, unknown> | undefined = undefined;

      try {
        const body = await response.json();
        serverMsg = body.message || serverMsg;
        details = body.details as Record<string, unknown> | undefined;
      } catch { /* not JSON */ }

      const friendlyMessage = mapHttpErrorToHumanMessage(response.status, serverMsg);
      const error: ApiError = {
        code: response.status.toString(),
        message: friendlyMessage,
        details,
      };

      if (response.status === 429) {
        dispatchGlobalToast(friendlyMessage, 'warning');
      } else if (response.status >= 500) {
        dispatchGlobalToast(friendlyMessage, 'error');
      }

      throw error;
    }

    try {
      return await response.json();
    } catch {
      return {} as T;
    }
  }

  private normalizeNetworkError(err: unknown): ApiError {
    if ((err as Error)?.name === 'AbortError') {
      const msg = "Request took a little too long. Take a deep breath and try again.";
      dispatchGlobalToast(msg, 'warning');
      return { code: 'TIMEOUT', message: msg };
    }
    if (!navigator.onLine) {
      const msg = "You appear to be offline. Please verify your internet connection.";
      dispatchGlobalToast(msg, 'warning');
      return { code: 'OFFLINE', message: msg };
    }
    const msg = (err as ApiError)?.message || 'Unable to connect to the wellness server right now.';
    return { code: (err as ApiError)?.code || 'NETWORK_ERROR', message: msg };
  }

  async get<T>(endpoint: string): Promise<T> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), API_TIMEOUT);
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'GET',
        headers: await buildHeaders(),
        cache: 'no-store',
        signal: controller.signal,
      });
      return await this.handleResponse<T>(res);
    } catch (err) {
      if ((err as ApiError)?.code) throw err;
      throw this.normalizeNetworkError(err);
    } finally {
      clearTimeout(id);
    }
  }

  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), API_TIMEOUT);
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: await buildHeaders(),
        body: data !== undefined ? JSON.stringify(data) : undefined,
        signal: controller.signal,
      });
      return await this.handleResponse<T>(res);
    } catch (err) {
      if ((err as ApiError)?.code) throw err;
      throw this.normalizeNetworkError(err);
    } finally {
      clearTimeout(id);
    }
  }

  async put<T>(endpoint: string, data?: unknown): Promise<T> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), API_TIMEOUT);
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'PUT',
        headers: await buildHeaders(),
        body: data !== undefined ? JSON.stringify(data) : undefined,
        signal: controller.signal,
      });
      return await this.handleResponse<T>(res);
    } catch (err) {
      if ((err as ApiError)?.code) throw err;
      throw this.normalizeNetworkError(err);
    } finally {
      clearTimeout(id);
    }
  }

  async patch<T>(endpoint: string, data?: unknown): Promise<T> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), API_TIMEOUT);
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'PATCH',
        headers: await buildHeaders(),
        body: data !== undefined ? JSON.stringify(data) : undefined,
        signal: controller.signal,
      });
      return await this.handleResponse<T>(res);
    } catch (err) {
      if ((err as ApiError)?.code) throw err;
      throw this.normalizeNetworkError(err);
    } finally {
      clearTimeout(id);
    }
  }

  async delete<T>(endpoint: string): Promise<T> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), API_TIMEOUT);
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'DELETE',
        headers: await buildHeaders(),
        signal: controller.signal,
      });
      return await this.handleResponse<T>(res);
    } catch (err) {
      if ((err as ApiError)?.code) throw err;
      throw this.normalizeNetworkError(err);
    } finally {
      clearTimeout(id);
    }
  }

  async uploadFile<T>(endpoint: string, file: File): Promise<T> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), API_TIMEOUT);
    try {
      const token = await getFreshToken();
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
        signal: controller.signal,
      });
      return await this.handleResponse<T>(res);
    } catch (err) {
      if ((err as ApiError)?.code) throw err;
      throw this.normalizeNetworkError(err);
    } finally {
      clearTimeout(id);
    }
  }
}

export const apiClient = ApiClient.getInstance();
