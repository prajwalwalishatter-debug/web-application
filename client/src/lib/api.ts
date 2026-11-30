/**
 * Centralized PlotPin API Client
 * Provides robust URL normalization, session retry, typed error classification,
 * and secure credential handling.
 */

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    message: string;
    statusCode?: number;
    details?: unknown;
  };
  timestamp?: string;
}

export interface HealthResponse {
  success: boolean;
  message: string;
  timestamp: string;
}

// -----------------------------------------------------------------------------
// Typed Error Classifications
// -----------------------------------------------------------------------------

export class NetworkError extends Error {
  readonly isNetworkError = true;
  constructor(
    message = 'Unable to connect to PlotPin server. Please verify the backend API is online.'
  ) {
    super(message);
    this.name = 'NetworkError';
  }
}

export class HttpError extends Error {
  readonly isHttpError = true;
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

export class InvalidResponseError extends Error {
  readonly isInvalidResponse = true;
  constructor(message = 'Received invalid response from server.') {
    super(message);
    this.name = 'InvalidResponseError';
  }
}

export class RequestAbortError extends Error {
  readonly isAbortError = true;
  constructor(message = 'Request was cancelled.') {
    super(message);
    this.name = 'AbortError';
  }
}

// -----------------------------------------------------------------------------
// Pure URL Normalization
// -----------------------------------------------------------------------------

/**
 * Normalizes base URL and endpoint into an absolute API path:
 * - Strips trailing slashes from base URL
 * - Avoids duplicate `/api/api`
 * - Ensures `/api` prefix is present without omitting it
 */
export function normalizeApiUrl(baseUrl: string, endpoint: string): string {
  const cleanBase = (baseUrl || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
  let ep = endpoint.trim();
  if (!ep.startsWith('/')) {
    ep = `/${ep}`;
  }

  // Base has /api at the end
  if (cleanBase.endsWith('/api')) {
    if (ep.startsWith('/api/')) {
      return `${cleanBase}${ep.substring(4)}`;
    }
    if (ep === '/api') {
      return cleanBase;
    }
    return `${cleanBase}${ep}`;
  }

  // Base does NOT have /api at the end
  if (!ep.startsWith('/api/') && ep !== '/api') {
    return `${cleanBase}/api${ep}`;
  }

  return `${cleanBase}${ep}`;
}

export const getApiBaseUrl = (): string => {
  const envUrl =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
    (typeof process !== 'undefined' &&
      (process.env?.VITE_API_URL || process.env?.VITE_API_BASE_URL)) ||
    'http://localhost:5000/api';
  return envUrl.replace(/\/+$/, '');
};

export const API_BASE_URL = getApiBaseUrl();

// -----------------------------------------------------------------------------
// ApiClient Implementation
// -----------------------------------------------------------------------------

export class ApiClient {
  private baseUrl: string;
  private accessToken: string | null = null;
  private refreshPromise: Promise<string | null> | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Refreshes access token using the HttpOnly cookie.
   * Deduplicates concurrent refresh attempts so only a single refresh network request runs.
   */
  async refreshSession(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        const refreshUrl = normalizeApiUrl(this.baseUrl, '/auth/refresh');
        const response = await fetch(refreshUrl, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
        });

        if (!response.ok) {
          this.setAccessToken(null);
          return null;
        }

        const data = (await response.json()) as ApiResponse<{ accessToken: string }>;
        const token = data.data?.accessToken || null;
        this.setAccessToken(token);
        return token;
      } catch {
        this.setAccessToken(null);
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  async request<T>(endpoint: string, options: RequestInit = {}, isRetry = false): Promise<T> {
    const url = normalizeApiUrl(this.baseUrl, endpoint);

    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    if (!isFormData && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    if (this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }

    let response: Response;
    try {
      response = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
      });
    } catch (err: unknown) {
      const error = err as Error;
      if (error?.name === 'AbortError') {
        throw new RequestAbortError(error.message);
      }
      if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
        // Safe development diagnostic without exposing secrets
        // eslint-disable-next-line no-console
        console.debug(`[API Network Failure] ${options.method || 'GET'} ${url}`);
      }
      throw new NetworkError(
        'Unable to connect to PlotPin server. Please verify the backend API is online.'
      );
    }

    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      // Safe development diagnostic log
      // eslint-disable-next-line no-console
      console.debug(`[API] ${options.method || 'GET'} ${url} -> ${response.status}`);
    }

    // Handle token expiration and attempt auto-refresh retry
    if (
      response.status === 401 &&
      !isRetry &&
      !endpoint.includes('/auth/login') &&
      !endpoint.includes('/auth/register') &&
      !endpoint.includes('/auth/refresh')
    ) {
      const newToken = await this.refreshSession();
      if (newToken) {
        return this.request<T>(endpoint, options, true);
      }
    }

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText || 'Request failed'}`;
      let errorDetails: unknown = undefined;

      try {
        const errorData = (await response.json()) as ApiResponse;
        if (errorData?.error?.message) {
          errorMessage = errorData.error.message;
        } else if (errorData?.message) {
          errorMessage = errorData.message;
        }
        if (errorData?.error?.details) {
          errorDetails = errorData.error.details;
        }
      } catch {
        // Fallback to response status text
      }

      throw new HttpError(response.status, errorMessage, errorDetails);
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw new InvalidResponseError('The server returned an unparseable response.');
    }
  }

  async get<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  async post<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<T> {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: isFormData ? (body as FormData) : body ? JSON.stringify(body) : undefined,
    });
  }

  async put<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<T> {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: isFormData ? (body as FormData) : body ? JSON.stringify(body) : undefined,
    });
  }

  async patch<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<T> {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    return this.request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: isFormData ? (body as FormData) : body ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  async checkHealth(): Promise<HealthResponse> {
    return this.get<HealthResponse>('/health');
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
