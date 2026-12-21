const API_BASE = import.meta.env.VITE_API_URL || '';

export function getStoredToken(): string | null {
  return sessionStorage.getItem('auction_token');
}

export function setStoredToken(token: string | null): void {
  localStorage.removeItem('auction_token');
  if (token) {
    sessionStorage.setItem('auction_token', token);
  } else {
    sessionStorage.removeItem('auction_token');
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export function getExportUrl(type: 'csv' | 'pdf' | 'template'): string {
  if (type === 'template') return `${API_BASE}/api/admin/players/template`;
  return `${API_BASE}/api/export/${type}`;
}
