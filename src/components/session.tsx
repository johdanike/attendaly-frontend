'use client'

import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiError, download, request, SESSION_CHANGED, SIGNED_OUT, signOut, type Page } from '@/lib/api'
import { may } from '@/lib/access'
import { dropForeignPush, turnOffPush } from '@/lib/push'
import type { Organization, Permission, User } from '@/lib/types'
import { useToast } from './providers'
import { Failure, Loading } from './ui'

const CHOSEN = 'attendaly.organization'

interface Session {
  user: User
  organizations: Organization[]
  /** The one being worked in; null for someone who belongs to none yet. */
  organization: Organization | null
  choose: (id: string) => void
  leave: () => Promise<void>
}
const SessionContext = createContext<Session | null>(null)

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession needs SessionProvider')
  return session
}

/** The current organization with what the caller may do in it. Only for pages inside the app, which guarantees there is one. */
export function useOrganization() {
  const { organization } = useSession()
  if (!organization) throw new Error('No organization chosen')
  const can = (permission: Permission) => may(organization, permission)
  return { organization, can, showsCodes: can('PRESENCE_DISPLAY'), takesPart: can('ATTENDANCE_CHECK_IN') }
}

/** Everything inside belongs to a signed-in person. Others are sent to sign in and then back. */
export function SessionProvider({ children, organizationId }: { children: ReactNode; organizationId?: string }) {
  const router = useRouter()
  const queries = useQueryClient()
  const toast = useToast()
  const user = useQuery({ queryKey: ['me'], queryFn: async () => (await request<User>('GET', '/users/me')).data })
  const organizations = useQuery({
    queryKey: ['organizations'], enabled: !!user.data, queryFn: async () => (await request<Organization[]>('GET', '/organizations')).data,
  })
  const userId = user.data?.id
  useEffect(() => { if (userId) void dropForeignPush(userId) }, [userId])
  // Read at once: a moment without it would open someone's first organization and ask it for another one's session or queue
  const [chosen, setChosen] = useState(() => (typeof window === 'undefined' ? null : localStorage.getItem(CHOSEN)))

  useEffect(() => {
    const goSignIn = () => {
      queries.clear()
      router.replace(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)
    }
    // Someone signed in or out in another tab: nothing on this page may belong to the wrong person
    const startOver = (event: StorageEvent) => { if (event.key === SESSION_CHANGED) { queries.clear(); location.reload() } }
    window.addEventListener(SIGNED_OUT, goSignIn)
    window.addEventListener('storage', startOver)
    return () => { window.removeEventListener(SIGNED_OUT, goSignIn); window.removeEventListener('storage', startOver) }
  }, [queries, router])

  const choose = useCallback((id: string) => { localStorage.setItem(CHOSEN, id); setChosen(id) }, [])
  const leave = useCallback(async () => {
    await turnOffPush()
    try {
      await signOut()
    } catch {
      return toast('You are still signed in. Check your connection and try again.', true)
    }
    localStorage.removeItem(CHOSEN)
    sessionStorage.clear()
    queries.clear()
    router.replace('/login')
  }, [queries, router, toast])

  const session = useMemo(() => {
    if (!user.data || !organizations.data) return null
    const wanted = organizationId ?? chosen
    const organization = organizations.data.find((o) => o.id === wanted) ?? (organizationId ? null : organizations.data[0] ?? null)
    return { user: user.data, organizations: organizations.data, organization, choose, leave }
  }, [user.data, organizations.data, organizationId, chosen, choose, leave])

  const error = user.error ?? organizations.error
  if (session) return <SessionContext value={session}>{children}</SessionContext>
  if (error && !(error instanceof ApiError && error.status === 401)) {
    return <div className="grid min-h-dvh place-items-center p-6"><Failure error={error} retry={() => { void user.refetch(); void organizations.refetch() }} /></div>
  }
  return <div className="grid min-h-dvh place-items-center"><Loading /></div>
}

/**
 * Reads from the backend. Answers are kept per organization, so switching never shows another one's data.
 * With `keep` the last answer stays up while a filter changes; only for pages outside any organization.
 */
export function useGet<T>(path: string | null, options: { every?: number; keep?: boolean } = {}) {
  const organizationId = useContext(SessionContext)?.organization?.id ?? null
  return useQuery({
    queryKey: [organizationId, path], enabled: path !== null, refetchInterval: options.every, placeholderData: options.keep ? keepPreviousData : undefined,
    queryFn: async () => (await request<T>('GET', path!, undefined, organizationId)).data,
  })
}

/** All pages at once, for lists people pick from. Stops at a thousand. */
export function useAll<T>(path: string | null) {
  const organizationId = useContext(SessionContext)?.organization?.id ?? null
  return useQuery({
    queryKey: [organizationId, path, 'all'], enabled: path !== null,
    queryFn: async () => {
      const items: T[] = []
      for (let page = 0; page < 5; page++) {
        const { data } = await request<Page<T>>('GET', `${path}?size=200&page=${page}`, undefined, organizationId)
        items.push(...data.items)
        if (!data.hasNext) break
      }
      return items
    },
  })
}

export type Outcome<T> = { ok: true; data: T } | { ok: false; error: ApiError }
interface SendOptions { quiet?: boolean; quietErrors?: boolean }

/** Makes changes, one at a time, says how they went, and refreshes what is on screen. */
export function useSend() {
  const organizationId = useContext(SessionContext)?.organization?.id ?? null
  const queries = useQueryClient()
  const toast = useToast()
  const running = useRef(false)
  const [busy, setBusy] = useState(false)

  const send = useCallback(async <T,>(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown, options: SendOptions = {}): Promise<Outcome<T>> => {
    if (running.current) return { ok: false, error: new ApiError(0, 'BUSY', '') }
    running.current = true
    setBusy(true)
    try {
      const { data, message } = await request<T>(method, path, body, organizationId)
      if (!options.quiet) toast(message)
      await queries.invalidateQueries()
      return { ok: true, data }
    } catch (e) {
      const error = e instanceof ApiError ? e : new ApiError(0, 'INTERNAL_ERROR', 'Something went wrong. Please try again.')
      if (!options.quietErrors) toast(error.message, true)
      return { ok: false, error }
    } finally {
      running.current = false
      setBusy(false)
    }
  }, [organizationId, queries, toast])

  return { send, busy }
}

/** Saves a file from the backend. `busy` says which one is on its way. */
export function useDownload() {
  const organizationId = useContext(SessionContext)?.organization?.id ?? null
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  const start = async (path: string, name: string) => {
    if (busy) return
    setBusy(name)
    try {
      await download(path, organizationId)
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'The download failed. Please try again.', true)
    } finally {
      setBusy(null)
    }
  }
  return { download: start, busy }
}
