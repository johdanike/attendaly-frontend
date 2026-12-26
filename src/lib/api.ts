/** Talks to the backend through this site's own server, which holds the tokens. */

import { learnTime } from './clock'

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message)
  }
}

export interface Answer<T> { data: T; message: string }
export interface Page<T> { items: T[]; page: number; size: number; hasNext: boolean }
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

const REFRESHED_AT = 'attendaly.refreshed-at'
export const SIGNED_OUT = 'attendaly:signed-out'

/**
 * Keys of changes nobody has answered yet. Trying the same thing again after a dropped connection reuses the key, so the
 * backend can tell it is a repeat and not do it twice.
 */
const unanswered = new Map<string, string>()

export function newId(): string {
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16)) // pages opened over plain http
  bytes[6] = (bytes[6]! & 0x0f) | 0x40
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

/** Fetches a file the backend makes and hands it to the browser to save. */
export async function download(path: string, organizationId?: string | null) {
  const startedAt = Date.now()
  const attempt = () => send(`/api/v1${path}`, { headers: organizationId ? { 'x-organization-id': organizationId } : {} })
  let response = await attempt()
  if (response.status === 401 && await refresh(startedAt)) response = await attempt()
  if (response.status === 401) window.dispatchEvent(new Event(SIGNED_OUT))
  if (!response.ok) await read(response)
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? 'attendaly-report'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export async function request<T>(method: Method, path: string, body?: unknown, organizationId?: string | null): Promise<Answer<T>> {
  const payload = body === undefined || body instanceof Blob ? body : JSON.stringify(body)
  const headers: Record<string, string> = {}
  if (payload !== undefined) headers['content-type'] = payload instanceof Blob ? payload.type : 'application/json'
  if (organizationId) headers['x-organization-id'] = organizationId

  const anonymous = path.startsWith('/auth/') || path.startsWith('/guest/')
  const slot = method === 'POST' && !anonymous ? [organizationId, path, payload].join('|') : null
  if (slot) {
    const key = unanswered.get(slot) ?? newId()
    unanswered.set(slot, key)
    headers['idempotency-key'] = key
  }

  const startedAt = Date.now()
  const attempt = () => send(`/api/v1${path}`, { method, headers, body: payload })
  let response = await attempt()
  if (response.status === 401 && !anonymous) {
    if (await refresh(startedAt)) response = await attempt()
    if (response.status === 401) window.dispatchEvent(new Event(SIGNED_OUT))
  }
  return read<T>(response, () => slot && unanswered.delete(slot))
}

/** Changes whenever someone signs in or out. All tabs share one sign-in, so the others must drop what they show. */
export const SESSION_CHANGED = 'attendaly.session'
const announce = () => localStorage.setItem(SESSION_CHANGED, newId())

export async function signIn(email: string, password: string) {
  await read(await send('/api/session/login', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }),
  }))
  announce()
}

export async function signOut() {
  unanswered.clear()
  await read(await send('/api/session/logout', { method: 'POST' }))
  announce()
}

async function send(url: string, init: RequestInit) {
  try {
    const response = await fetch(url, { ...init, cache: 'no-store' })
    learnTime(response.headers.get('date'))
    return response
  } catch {
    throw new ApiError(0, 'OFFLINE', 'You seem to be offline. Check your connection and try again.')
  }
}

async function read<T>(response: Response, answered?: () => void): Promise<Answer<T>> {
  const body = await response.json().catch(() => null)
  const code: string = body?.code ?? 'INTERNAL_ERROR'
  if (response.status !== 503 && code !== 'REQUEST_IN_PROGRESS') answered?.()
  if (!response.ok || !body) throw new ApiError(response.status, code, body?.message ?? 'Something went wrong. Please try again.')
  return { data: body.data as T, message: body.message ?? '' }
}

let refreshing: Promise<boolean> | null = null

/** A refresh token works once, so only one tab may use it at a time; the others wait and share the result. */
function refresh(since: number): Promise<boolean> {
  refreshing ??= exclusively(async () => {
    if (Number(localStorage.getItem(REFRESHED_AT) ?? 0) > since) return true
    const response = await send('/api/session/refresh', { method: 'POST' })
    if (response.ok) localStorage.setItem(REFRESHED_AT, String(Date.now()))
    else if (response.status !== 401) await read(response)
    return response.ok
  }).finally(() => { refreshing = null })
  return refreshing
}

async function exclusively(work: () => Promise<boolean>): Promise<boolean> {
  return navigator.locks ? await navigator.locks.request('attendaly-refresh', work) : work()
}
