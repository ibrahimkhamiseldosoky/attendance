export const API_BASE: string =
  (typeof import.meta !== 'undefined' &&
    (import.meta as any).env &&
    (import.meta as any).env.VITE_API_BASE) ||
  'http://127.0.0.1:4000'

let _isSupabaseReady = true

export function isSupabaseReady(): boolean {
  return _isSupabaseReady
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || res.statusText)
  }
  return (await res.json()) as T
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
  })
  return handle<T>(res)
}

export async function apiSend<T>(
  path: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: typeof body !== 'undefined' ? JSON.stringify(body) : undefined,
  })
  return handle<T>(res)
}

export async function ensureApiReady(timeoutMs = 3500): Promise<boolean> {
  const controller = new AbortController()
  const to = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(`${API_BASE}/api/health`, {
      credentials: 'include',
      signal: controller.signal,
    })
    clearTimeout(to)
    if (!res.ok) {
      _isSupabaseReady = false
      return false
    }
    const data = await res.json().catch(() => null)
    _isSupabaseReady = Boolean(data && (data as any).ok === true)
    return _isSupabaseReady
  } catch {
    clearTimeout(to)
    _isSupabaseReady = false
    return false
  }
}
