import { beforeEach, expect, it, vi } from 'vitest'

type Call = [url: string, init: RequestInit & { headers: Record<string, string> }]
const answer = (status: number, body: object) => new Response(JSON.stringify(body), { status })
const ok = (data: unknown = 1) => answer(200, { success: true, message: 'Done.', data })
const fetches = vi.fn()
const events = vi.fn()
let api: typeof import('@/lib/api')

beforeEach(async () => {
  vi.resetModules()
  fetches.mockReset()
  events.mockReset()
  const saved = new Map<string, string>()
  vi.stubGlobal('fetch', fetches)
  vi.stubGlobal('window', { dispatchEvent: events })
  vi.stubGlobal('localStorage', { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => saved.set(k, v) })
  vi.stubGlobal('navigator', {})
  api = await import('@/lib/api')
})
const calls = () => fetches.mock.calls as Call[]
const key = (i: number) => calls()[i]![1].headers['idempotency-key']

it('repeats an unanswered change under the same key, and uses a new key once it was answered', async () => {
  fetches.mockRejectedValueOnce(new TypeError('offline')).mockImplementation(async () => ok())
  await expect(api.request('POST', '/queues', { name: 'A' }, 'org')).rejects.toMatchObject({ code: 'OFFLINE' })
  await api.request('POST', '/queues', { name: 'A' }, 'org')
  await api.request('POST', '/queues', { name: 'A' }, 'org')
  expect(key(0)).toBeTruthy()
  expect(key(1)).toBe(key(0))
  expect(key(2)).not.toBe(key(1))
})

it('never shares a key between organizations or different changes', async () => {
  fetches.mockRejectedValue(new TypeError('offline'))
  for (const [body, org] of [[{ n: 1 }, 'a'], [{ n: 2 }, 'a'], [{ n: 1 }, 'b']] as const) await api.request('POST', '/queues', body, org).catch(() => {})
  expect(new Set([key(0), key(1), key(2)]).size).toBe(3)
})

it('refreshes once for many requests that find the session expired', async () => {
  let fresh = false
  fetches.mockImplementation(async (url: string) => {
    if (url === '/api/session/refresh') { fresh = true; return ok() }
    return fresh ? ok() : answer(401, { code: 'UNAUTHORIZED', message: 'x' })
  })
  await Promise.all([api.request('GET', '/a'), api.request('GET', '/b'), api.request('GET', '/c')])
  expect(calls().filter(([url]) => url === '/api/session/refresh')).toHaveLength(1)
  expect(events).not.toHaveBeenCalled()
})

it('says so when the session is really over', async () => {
  fetches.mockImplementation(async () => answer(401, { code: 'UNAUTHORIZED', message: 'Please sign in to continue.' }))
  await expect(api.request('GET', '/a')).rejects.toMatchObject({ status: 401 })
  expect(events).toHaveBeenCalledOnce()
})

it('does not sign people out because the backend is down', async () => {
  fetches.mockImplementation(async (url: string) => (url === '/api/session/refresh' ? answer(503, { code: 'UNAVAILABLE', message: 'Down.' }) : answer(401, {})))
  await expect(api.request('GET', '/a')).rejects.toMatchObject({ status: 503 })
  expect(events).not.toHaveBeenCalled()
})
