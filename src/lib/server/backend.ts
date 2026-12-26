import 'server-only'
import { NextResponse, type NextRequest } from 'next/server'

export const ACCESS_COOKIE = 'attendaly_access'
export const REFRESH_COOKIE = 'attendaly_refresh'
const MAX_BODY = 1024 * 1024
const PASSED_ON = ['content-type', 'x-organization-id', 'idempotency-key', 'x-correlation-id', 'x-forwarded-for', 'user-agent']

export interface Tokens { accessToken: string; refreshToken: string; expiresIn: number }

/** The same shape as the backend's own errors, so the browser handles both alike. */
export function failure(status: number, code: string, message: string) {
  return NextResponse.json({ success: false, status, code, message }, { status })
}

/** Cookies travel with every request, so a change must come from this site's own pages. */
export function isForeign(request: NextRequest) {
  const origin = request.headers.get('origin')
  if (!origin) return request.headers.get('sec-fetch-site') === 'cross-site'
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(origin).host !== host
  } catch {
    return true
  }
}

export async function callBackend(request: NextRequest, path: string, body?: BodyInit) {
  const headers = new Headers({ accept: 'application/json' })
  for (const name of PASSED_ON) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  if (typeof body === 'string') headers.set('content-type', 'application/json')
  const token = request.cookies.get(ACCESS_COOKIE)?.value
  if (token && !path.startsWith('/auth/')) headers.set('authorization', `Bearer ${token}`)
  try {
    const answer = await fetch(`${process.env.API_URL ?? 'https://attendaly-backend.onrender.com'}/api/v1${path}`, {
      method: request.method, headers, body, cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(20_000),
    })
    // While the backend starts or restarts, its host answers with a web page of its own
    if (answer.status < 502 || answer.headers.get('content-type')?.includes('json')) return answer
  } catch { /* not reachable either */ }
  return failure(503, 'UNAVAILABLE', 'Attendaly is not reachable right now. Please try again.')
}

export async function readBody(request: NextRequest) {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return null
  const body = await request.arrayBuffer()
  return body.byteLength > MAX_BODY ? null : body
}
