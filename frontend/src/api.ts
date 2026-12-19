// The backend address. Can be overridden at deploy time with VITE_API_URL.
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

// Fetches JSON from the backend. <T> is the type of data we expect back.
export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(API_URL + path);
  if (!response.ok) {
    // 404, 500 etc. become errors the calling page can catch and display.
    throw new Error(`Request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}