export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      credentials: 'include',
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
      ...init,
    });
    const text = await res.text();
    const parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    if (!res.ok) {
      return {
        ok: false,
        error: typeof parsed.error === 'string' ? parsed.error : `Request failed (${res.status})`,
      };
    }
    return { ok: true, data: parsed as T };
  } catch {
    return { ok: false, error: 'Network error. Please check your connection.' };
  }
}
