import { env } from '@/lib/env';

const XSRF_COOKIE_NAME = 'XSRF-TOKEN';
const CSRF_ENDPOINT = '/auth/csrf';

let inFlightCsrfInit: Promise<string | null> | null = null;

/**
 * Reads the non-HttpOnly `XSRF-TOKEN` cookie set by Spring Security's `CookieCsrfTokenRepository`.
 * Returns `null` when absent. Never reads or accesses any JWT cookie.
 */
export function readCsrfTokenFromCookie(): string | null {
  if (typeof document === 'undefined' || !document.cookie) {
    return null;
  }

  const cookies = document.cookie.split(';');
  for (const entry of cookies) {
    const trimmed = entry.trim();
    if (!trimmed) {
      continue;
    }
    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex <= 0) {
      continue;
    }
    const name = trimmed.slice(0, separatorIndex);
    if (name === XSRF_COOKIE_NAME) {
      const rawValue = trimmed.slice(separatorIndex + 1);
      if (!rawValue) {
        return null;
      }
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return rawValue;
      }
    }
  }

  return null;
}

async function fetchCsrfCookie(): Promise<string | null> {
  const response = await fetch(`${env.apiBaseUrl}${CSRF_ENDPOINT}`, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to initialize CSRF token (HTTP ${response.status}).`);
  }

  return readCsrfTokenFromCookie();
}

/**
 * Ensures an `XSRF-TOKEN` cookie exists before a mutating request (`POST`, `PUT`, `PATCH`, `DELETE`).
 * Deduplicates concurrent initialization calls.
 */
export async function ensureCsrfToken(forceRefresh = false): Promise<string | null> {
  if (!forceRefresh) {
    const existing = readCsrfTokenFromCookie();
    if (existing) {
      return existing;
    }
  }

  if (!inFlightCsrfInit) {
    inFlightCsrfInit = fetchCsrfCookie().finally(() => {
      inFlightCsrfInit = null;
    });
  }

  return inFlightCsrfInit;
}
