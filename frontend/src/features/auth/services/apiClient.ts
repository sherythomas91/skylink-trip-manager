import { env } from '../../../config/env';
import { getAccessToken } from './authService';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Calls the backend with the current access token (refreshed only if near expiry). */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${env.apiBaseUrl}${path}`, { ...init, headers });
  if (!response.ok) {
    throw new ApiError(
      response.status,
      response.status === 401
        ? 'The backend rejected your session.'
        : response.status === 403
          ? 'You do not have permission to do that.'
          : 'The backend request failed.',
    );
  }
  return (await response.json()) as T;
}

export interface BackendIdentity {
  subject: string;
  username?: string;
  authorities: string[];
}

export const fetchBackendIdentity = () => apiFetch<BackendIdentity>('/api/v1/auth/me');
