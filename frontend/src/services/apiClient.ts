import { env } from '@/lib/env';
import type { ApiErrorCode, ApiErrorResponse } from '@/types/api';
import { ensureCsrfToken, readCsrfTokenFromCookie } from './csrf';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const CSRF_HEADER_NAME = 'X-XSRF-TOKEN';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly fieldErrors: Record<string, string>;
  readonly path?: string;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    fieldErrors: Record<string, string> = {},
    path?: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.path = path;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isCsrfInvalid(): boolean {
    return this.status === 403 && this.code === 'CSRF_INVALID';
  }
}

export type QueryParamValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryParamValue>;

export function buildQueryString(params?: QueryParams): string {
  if (!params) {
    return '';
  }
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const serialized = search.toString();
  return serialized ? `?${serialized}` : '';
}

export type UnauthorizedHandler = (error: ApiClientError, normalizedPath: string) => void;

const unauthorizedHandlers = new Set<UnauthorizedHandler>();

/**
 * Registers a listener notified when a protected request receives HTTP 401.
 * Returns an unsubscribe function. Used by Phase 6 auth state bootstrapping.
 */
export function registerUnauthorizedHandler(handler: UnauthorizedHandler): () => void {
  unauthorizedHandlers.add(handler);
  return () => {
    unauthorizedHandlers.delete(handler);
  };
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: QueryParams;
  skipAuthErrorHandler?: boolean;
  retryOnCsrfFailure?: boolean;
}

function normalizePath(path: string): string {
  return path.startsWith('/') ? path : `/${path}`;
}

function isJsonSerializableBody(body: unknown): body is Record<string, unknown> | unknown[] | string | number | boolean {
  if (body === undefined || body === null) {
    return false;
  }
  if (
    typeof FormData !== 'undefined' &&
    (body instanceof FormData || body instanceof URLSearchParams || body instanceof Blob)
  ) {
    return false;
  }
  return true;
}

async function parseErrorResponse(response: Response): Promise<Partial<ApiErrorResponse> | null> {
  try {
    const text = await response.text();
    if (!text) {
      return null;
    }
    return JSON.parse(text) as Partial<ApiErrorResponse>;
  } catch {
    return null;
  }
}

async function executeFetch(
  url: string,
  method: string,
  hasJsonBody: boolean,
  serializedBody: BodyInit | undefined,
  options: ApiRequestOptions,
): Promise<Response> {
  const {
    body: _ignoredBody,
    query: _ignoredQuery,
    skipAuthErrorHandler: _ignoredSkipAuth,
    retryOnCsrfFailure: _ignoredRetry,
    headers: optionHeaders,
    ...fetchInit
  } = options;
  void _ignoredBody;
  void _ignoredQuery;
  void _ignoredSkipAuth;
  void _ignoredRetry;

  const headers = new Headers(optionHeaders);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (hasJsonBody && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (MUTATING_METHODS.has(method)) {
    let csrfToken = readCsrfTokenFromCookie();
    if (!csrfToken) {
      csrfToken = await ensureCsrfToken(false);
    }
    if (csrfToken) {
      headers.set(CSRF_HEADER_NAME, csrfToken);
    }
  }

  return fetch(url, {
    ...fetchInit,
    method,
    body: serializedBody,
    credentials: 'include',
    headers,
  });
}

/**
 * Core cookie-based HTTP client for WORKLY's Spring Boot REST API.
 * Enforces `credentials: 'include'`, automatic `XSRF-TOKEN` -> `X-XSRF-TOKEN` handling,
 * normalized `ApiClientError` errors, and safe empty/204 response parsing.
 */
export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const cleanPath = normalizePath(path);
  const queryString = buildQueryString(options.query);
  const url = `${env.apiBaseUrl}${cleanPath}${queryString}`;
  const method = (options.method ?? 'GET').toUpperCase();
  const retryOnCsrf = options.retryOnCsrfFailure ?? true;

  let serializedBody: BodyInit | undefined;
  let hasJsonBody = false;

  if (options.body !== undefined) {
    if (isJsonSerializableBody(options.body) && typeof options.body !== 'string') {
      serializedBody = JSON.stringify(options.body);
      hasJsonBody = true;
    } else {
      serializedBody = options.body as BodyInit;
      hasJsonBody = typeof options.body === 'string';
    }
  }

  let response: Response;
  try {
    response = await executeFetch(url, method, hasJsonBody, serializedBody, options);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    if (error instanceof ApiClientError) {
      throw error;
    }
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Unable to reach the WORKLY server. Check your connection and try again.',
    );
  }

  if (!response.ok) {
    let payload = await parseErrorResponse(response);

    if (
      retryOnCsrf &&
      MUTATING_METHODS.has(method) &&
      response.status === 403 &&
      payload?.code === 'CSRF_INVALID'
    ) {
      try {
        await ensureCsrfToken(true);
        response = await executeFetch(url, method, hasJsonBody, serializedBody, options);
        if (response.ok) {
          payload = null;
        } else {
          payload = await parseErrorResponse(response);
        }
      } catch {
        // Fall through and surface original/normalized error below
      }
    }

    if (!response.ok) {
      const apiError = new ApiClientError(
        response.status,
        payload?.code ?? 'REQUEST_FAILED',
        payload?.message ?? `Request failed with status ${response.status}.`,
        payload?.fieldErrors ?? {},
        payload?.path,
      );

      if (apiError.status === 401 && !options.skipAuthErrorHandler) {
        for (const handler of unauthorizedHandlers) {
          handler(apiError, cleanPath);
        }
      }

      throw apiError;
    }
  }

  if (response.status === 204 || response.status === 205) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiClientError(
      response.status,
      'INVALID_REQUEST',
      'Received an invalid JSON response from the WORKLY server.',
    );
  }
}

export function apiGet<T>(path: string, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'GET' });
}

export function apiPost<T>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>,
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'POST', body });
}

export function apiPut<T>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>,
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'PUT', body });
}

export function apiPatch<T>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>,
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'PATCH', body });
}

export function apiDelete<T = void>(
  path: string,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>,
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'DELETE' });
}
