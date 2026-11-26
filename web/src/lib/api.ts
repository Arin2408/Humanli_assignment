import type { PageMeta } from './types'

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1'
const TOKEN_KEY = 'helpdesk.token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler
}

interface Envelope<T> { data: T; meta: PageMeta }

export async function request<T>(method: string, path: string, body?: unknown): Promise<Envelope<T>> {
  const token = tokenStore.get()
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }
  if (res.status === 204) return { data: undefined as T, meta: {} as PageMeta }
  const json = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized()
    const details: { field: string; message: string }[] = json?.error?.details ?? []
    const text = details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message)).join('. ')
    throw new ApiError(res.status, text || json?.error?.message || 'Something went wrong')
  }
  return json
}

export const get = <T,>(path: string) => request<T>('GET', path)
export const post = <T,>(path: string, body: unknown) => request<T>('POST', path, body).then((r) => r.data)
export const patch = <T,>(path: string, body?: unknown) => request<T>('PATCH', path, body).then((r) => r.data)
export const del = (path: string) => request<void>('DELETE', path)
