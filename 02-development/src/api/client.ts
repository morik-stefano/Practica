/**
 * HTTP-клиент для работы с API картинг-центра
 * Нативный fetch + интерцептор для refresh токена
 */

import { API_BASE_URL } from '@/utils/constants';
import { getItem, setItem } from '@/utils/storage';
import { AUTH_TOKEN_KEY, AUTH_REFRESH_KEY } from '@/utils/constants';
import type { ApiError, TokenPair } from './generated';

class ApiClient {
  private baseUrl: string;
  private onUnauthorized?: () => void;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  setOnUnauthorized(callback: () => void) {
    this.onUnauthorized = callback;
  }

  private getAccessToken(): string | null {
    return getItem<string>(AUTH_TOKEN_KEY);
  }

  private getRefreshToken(): string | null {
    return getItem<string>(AUTH_REFRESH_KEY);
  }

  private async refreshTokens(): Promise<TokenPair | null> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return null;

    try {
      const res = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!res.ok) return null;

      const data: TokenPair = await res.json();
      setItem(AUTH_TOKEN_KEY, data.access_token);
      setItem(AUTH_REFRESH_KEY, data.refresh_token);
      return data;
    } catch {
      return null;
    }
  }

  async request<T>(
    path: string,
    options: RequestInit & {
      params?: Record<string, string | string[] | boolean | number | undefined>;
      idempotencyKey?: string;
    } = {},
  ): Promise<T> {
    const { params, idempotencyKey, ...fetchOptions } = options;

    // Build URL with query params
    let url = `${this.baseUrl}${path}`;
    if (params) {
      const searchParams = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value === undefined) continue;
        if (Array.isArray(value)) {
          value.forEach((v) => searchParams.append(key, v));
        } else {
          searchParams.append(key, String(value));
        }
      }
      const qs = searchParams.toString();
      if (qs) url += `?${qs}`;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(fetchOptions.headers as Record<string, string>),
    };

    // Add auth token
    const token = this.getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Add idempotency key
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }

    const makeRequest = async (): Promise<T> => {
      const response = await fetch(url, {
        ...fetchOptions,
        headers,
      });

      // Handle 401 — try to refresh token
      if (response.status === 401 && this.getRefreshToken()) {
        const newTokens = await this.refreshTokens();
        if (newTokens) {
          headers['Authorization'] = `Bearer ${newTokens.access_token}`;
          const retryResponse = await fetch(url, {
            ...fetchOptions,
            headers,
          });
          if (!retryResponse.ok) {
            throw await this.handleError(retryResponse);
          }
          return retryResponse.json();
        }
        // Refresh failed — logout
        if (this.onUnauthorized) {
          this.onUnauthorized();
        }
        throw new ApiRequestError('unauthorized', 'Сессия истекла. Войдите снова.');
      }

      if (!response.ok) {
        throw await this.handleError(response);
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return undefined as T;
      }

      return response.json();
    };

    return makeRequest();
  }

  private async handleError(response: Response): Promise<ApiRequestError> {
    try {
      const error: ApiError = await response.json();
      return new ApiRequestError(error.code, error.message, error.details);
    } catch {
      return new ApiRequestError(
        'internal_error',
        'Что‑то пошло не так. Попробуйте позже.',
      );
    }
  }
}

export class ApiRequestError extends Error {
  code: string;
  details?: Record<string, unknown>;

  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.details = details;
  }
}

export const apiClient = new ApiClient(API_BASE_URL);