// api.ts — Authenticated API request helper
// ─────────────────────────────────────────────────────────────────────────────
// Always calls getIdToken() before every request.
// Firebase returns the cached token or auto-refreshes it if near expiry.
// This is the correct session handling pattern — never store the token manually.
// ─────────────────────────────────────────────────────────────────────────────

import { auth } from './firebase';
import { signOut } from 'firebase/auth';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001';

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error('Not authenticated');
  }

  // Always get a fresh (or cached) token — Firebase handles auto-refresh
  const token = await currentUser.getIdToken();

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  // If the backend says the token is invalid, sign out entirely
  if (response.status === 401) {
    await signOut(auth);
    throw new Error('Session expired. Please log in again.');
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody?.message ?? `Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}
