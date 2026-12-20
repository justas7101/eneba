// The backend address. Can be overridden at deploy time with VITE_API_URL.
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

// The login token lives in localStorage so it survives page reloads.
const TOKEN_KEY = 'token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// An error that remembers the HTTP status (404, 401...), so callers can react to it.
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// One function for every request. <T> is the type of JSON we expect back.
async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};

  // Signed in? Prove it to the backend on every request.
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(API_URL + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    // Our backend answers errors as {"error": "..."}; use that text when it's there.
    let message = `Request failed: ${response.status}`;
    try {
      const data = await response.json();
      if (data.error) message = data.error;
    } catch {
      // the body wasn't JSON: keep the generic message
    }
    throw new ApiError(response.status, message);
  }

  return response.json() as Promise<T>;
}

export const apiGet = <T>(path: string) => request<T>('GET', path);
export const apiPost = <T>(path: string, body?: unknown) => request<T>('POST', path, body);