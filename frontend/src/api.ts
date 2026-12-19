// The backend address. Can be overridden at deploy time with VITE_API_URL.
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

// An error that remembers the HTTP status (404, 500...), so pages can react to it.
export class ApiError extends Error {
  status: number;

  constructor(status: number) {
    super(`Request failed: ${status}`);
    this.status = status;
  }
}

// Fetches JSON from the backend. <T> is the type of data we expect back.
export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(API_URL + path);
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return response.json() as Promise<T>;
}