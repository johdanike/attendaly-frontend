'use client'

import { Maximize, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Logo } from '@/components/brand'
import { Qr } from '@/components/qr'
import { useAll, useGet, useOrganization } from '@/components/session'
import { ButtonLink, Failure, IconButton, Loading } from '@/components/ui'
import { ApiError, request } from '@/lib/api'
import { checkInPath, methodsOf, type Kind } from '@/lib/check-in'
import { rightNow } from '@/lib/clock'
import type { AttendanceSession, Challenge, Event, Policy, Queue, QueueStatus } from '@/lib/types'

const SOURCE = { session: '/attendance/sessions/', event: '/events/', queue: '/queues/' }
const BACK = { session: '/app/sessions/', event: '/app/events/', queue: '/app/queues/' }

/** The screen by the door. Codes change by themselves; it never shows who came. */
export function Display({ kind, id }: { kind: Kind; id: string }) {
  const router = useRouter()
  const { organization, showsCodes } = useOrganization()
  const subject = useGet<AttendanceSession | Event | Queue>(`${SOURCE[kind]}${id}`, { every: 10_000 })
  const queue = useGet<QueueStatus>(kind === 'queue' ? `/queues/${id}/status` : null, { every: 4_000 })
  const rules = useAll<Policy>(showsCodes ? '/presence/policies' : null)
  useAwake()

  const policyId = subject.data?.presencePolicyId
  const rule = rules.data?.find((r) => r.id === policyId)
  const methods = methodsOf(rule)
  const open = subject.data?.status === 'OPEN'
  const active = open && showsCodes && !!rule
  const qr = useCode('QR', active && methods.scan, policyId, id, organization.id)
  const pin = useCode('PIN', active && methods.type, policyId, id, organization.id)

  if (!subject.data || (showsCodes && !rules.data)) {
    const error = subject.error ?? rules.error
    return <div className="grid min-h-dvh place-items-center">{error ? <Failure error={error} retry={() => { void subject.refetch(); void rules.refetch() }} /> : <Loading />}</div>
  }
  const link = (challengeId?: string) => location.origin + checkInPath(kind, id, organization.id, challengeId)
  const waiting = active && ((methods.scan && !qr.code) || (methods.type && !pin.code))
  const verb = kind === 'queue' ? 'join the queue' : 'check in'
  return (
    <div className="flex min-h-dvh flex-col bg-brand-950 text-white">
      <header className="flex items-center gap-2 p-4 sm:p-6"><Logo light /><span className="flex-1" />
        <IconButton label="Fill the screen" icon={Maximize} onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())} className="text-white/60 hover:bg-white/10 hover:text-white" />
        <IconButton label="Close" icon={X} onClick={() => router.push(BACK[kind] + id)} className="text-white/60 hover:bg-white/10 hover:text-white" />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-[3vmin] px-5 pb-8 text-center">
        <div><p className="text-[max(1rem,2.2vmin)] text-white/65">{organization.name}</p><h1 className="mt-1 text-[max(1.75rem,5.5vmin)] font-bold tracking-tight">{subject.data.name}</h1></div>
        {!showsCodes ? <p className="text-white/75">Ask an usher or a manager to show the code.</p>
          : !open ? <><p className="text-xl text-white/75">Check-in is not open.</p><ButtonLink look="light" href={BACK[kind] + id}>Go back</ButtonLink></>
          : !rule ? <p className="text-white/75">This needs no code.</p>
          : waiting ? (qr.error ?? pin.error) ? <p className="max-w-sm text-white/80">{(qr.error ?? pin.error)!.message} Trying again…</p> : <Loading label="Getting a code" />
          : (
            <div className="flex flex-col items-center justify-center gap-[2.5vmin]">
              <div><Qr text={link(qr.code?.id)} label={`Scan to ${verb}`} className="mx-auto size-[min(76vw,38vh)] rounded-3xl" /><p className="mt-4 text-[max(1rem,2.4vmin)] font-medium">Scan with your phone&apos;s camera</p></div>
              {pin.code && <div><p className="text-[max(1rem,2.6vmin)] text-white/75">{methods.either ? 'Or open Attendaly and type' : methods.scan ? 'Then type' : 'And type'}</p><p className="mt-2 font-display -mr-[0.08em] text-[max(3rem,9vmin)] leading-none font-bold tracking-[0.08em] tabular-nums">{pin.code.pin}</p></div>}
            </div>
          )}
        {active && !waiting && <Countdown until={(pin.code ?? qr.code)!.expiresAt} seconds={rule!.challengeExpirationSeconds} />}
        {queue.data && <p className="text-[max(1.1rem,3vmin)] font-medium">{queue.data.nowServing.length ? <>Now serving <span className="font-display font-bold text-signal">{queue.data.nowServing.map((n) => `#${n}`).join('  ')}</span></> : `${queue.data.waiting} waiting`}</p>}
        {methods.location && active && <p className="text-sm text-white/60">Your device will also ask to share your location.</p>}
      </main>
    </div>
  )
}

function Countdown({ until, seconds }: { until: string; seconds: number }) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.round((Date.parse(until) - rightNow()) / 1000)))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [until])
  return <div role="timer" aria-label={`A new code in ${left} seconds`} className="h-1.5 w-[min(70vw,26rem)] overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-signal transition-[width] duration-1000 ease-linear" style={{ width: `${Math.min(100, (left / seconds) * 100)}%` }} /></div>
}

/**
 * Keeps a fresh code on the screen. A scanned code stays valid until it expires, so it is replaced early and people caught
 * mid-scan still get in. There is only one typed code at a time, so it stays up for as long as it works.
 */
function useCode(type: 'QR' | 'PIN', active: boolean, policyId: string | undefined, contextId: string, organizationId: string) {
  const [code, setCode] = useState<Challenge>()
  const [error, setError] = useState<ApiError>()
  useEffect(() => {
    if (!active) { setCode(undefined); return }
    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    let expires = 0
    async function renew() {
      try {
        const { data } = await request<Challenge>('POST', '/presence/challenges', { policyId, contextId, type }, organizationId)
        if (stopped) return
        expires = Date.parse(data.expiresAt)
        setCode(data)
        setError(undefined)
        const life = expires - rightNow()
        timer = setTimeout(renew, Math.max(1000, type === 'QR' ? life / 2 : life - 1500))
      } catch (e) {
        if (stopped) return
        setError(e instanceof ApiError ? e : new ApiError(0, 'INTERNAL_ERROR', 'Something went wrong.'))
        if (rightNow() > expires) setCode(undefined) // better no code than one that will not work
        timer = setTimeout(renew, 4000)
      }
    }
    void renew()
    return () => { stopped = true; clearTimeout(timer) }
  }, [active, type, policyId, contextId, organizationId])
  return { code, error }
}

/** Asks the device not to dim while the code is up. */
function useAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let gone = false
    const hold = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock?.request('screen').then((l) => { if (gone) void l.release(); else lock = l }).catch(() => {})
    }
    hold()
    document.addEventListener('visibilitychange', hold)
    return () => { gone = true; document.removeEventListener('visibilitychange', hold); void lock?.release() }
  }, [])
}
