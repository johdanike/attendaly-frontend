import type { NextRequest } from 'next/server'
import { callBackend, failure, isForeign, readBody } from '@/lib/server/backend'

/** These answer with tokens, which only the session route may see. */
const HIDDEN = new Set(['auth/login', 'auth/refresh', 'auth/logout'])

/** Passes a request on to the backend, adding the caller's token from its cookie. */
async function proxy(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  if (HIDDEN.has(path.join('/').toLowerCase()) || path.some((part) => part === '.' || part === '..')) {
    return failure(404, 'RESOURCE_NOT_FOUND', 'Not found.')
  }
  const changes = request.method !== 'GET'
  if (changes && isForeign(request)) return failure(403, 'FORBIDDEN', 'This request came from another site.')
  const body = changes ? await readBody(request) : undefined
  if (body === null) return failure(413, 'INVALID_REQUEST', 'That is too large.')

  const target = '/' + path.map(encodeURIComponent).join('/') + request.nextUrl.search
  const answer = await callBackend(request, target, body?.byteLength ? body : undefined)
  const headers = new Headers({ 'cache-control': 'no-store' })
  for (const name of ['content-type', 'content-disposition', 'x-correlation-id', 'idempotent-replay']) {
    const value = answer.headers.get(name)
    if (value) headers.set(name, value)
  }
  return new Response(answer.body, { status: answer.status, headers })
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE }
