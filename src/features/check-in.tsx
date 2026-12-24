'use client'

import { useQuery } from '@tanstack/react-query'
import { CircleCheck } from 'lucide-react'
import Link from 'next/link'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Logo } from '@/components/brand'
import { useToast } from '@/components/providers'
import { Scanner } from '@/components/scanner'
import { SessionProvider, useGet, useSend, useSession } from '@/components/session'
import { Button, ButtonLink, Card, Check, Failure, fields, Input, Loaded, Loading } from '@/components/ui'
import { may } from '@/lib/access'
import { ApiError, newId, request, type Page } from '@/lib/api'
import { checkInPath, type Kind } from '@/lib/check-in'
import { time } from '@/lib/format'
import { locate } from '@/lib/locate'
import type { AddedGuests, AttendanceRecord, AttendanceSession, ConsentNotice, Event, Factor, GuestReceipt, GuestSession, PresenceProgress, Queue, User } from '@/lib/types'
import { rememberVisit } from '@/lib/visits'
import { ChildNames, PHONE, PickupCode } from './door'

export interface CheckInLink { kind: Kind; id: string; organizationId?: string; challengeId?: string }

/** Where every scanned code leads, for members and for people without an account alike. */
export function CheckIn(link: CheckInLink) {
  // Being signed out is an answer, not an error: errors are retried, which would clear a half-filled form
  const me = useQuery({
    queryKey: ['signed-in'], staleTime: Infinity,
    queryFn: () => request<User>('GET', '/users/me').then(() => true, (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) return false
      throw error
    }),
  })
  if (me.data === true) return <SessionProvider organizationId={link.organizationId}><SignedIn {...link} /></SessionProvider>
  if (me.data === false) return <Visitor {...link} />
  return <Frame>{me.error ? <Failure error={me.error} retry={() => void me.refetch()} /> : <Loading />}</Frame>
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 py-5">
      <Link href="/" className="self-start"><Logo /></Link>
      <main className="flex flex-1 animate-rise flex-col justify-center py-8">{children}</main>
    </div>
  )
}
function Heading({ over, title, children }: { over?: string; title: string; children?: ReactNode }) {
  return <div className="mb-6">{over && <p className="text-sm font-medium text-brand-700 dark:text-brand-300">{over}</p>}<h1 className="mt-1 text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>{children && <p className="mt-2 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{children}</p>}</div>
}
function Done({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 text-center" role="status">
      <span className="relative mx-auto grid size-20 place-items-center"><span className="absolute inset-0 animate-ring rounded-full border-2 border-emerald-500" /><CircleCheck className="size-16 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} /></span>
      <h1 className="mt-4 text-[28px] font-semibold tracking-tight">{title}</h1>{children && <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">{children}</p>}
    </div>
  )
}

/** Asks for a fresh code by camera, without leaving what has been filled in so far. */
function ScanAgain({ link, onChallenge }: { link: CheckInLink; onChallenge: (id: string) => void }) {
  const [on, setOn] = useState(false)
  if (!on) return <Button look="outline" className="w-full" onClick={() => setOn(true)}>Scan the code on the screen</Button>
  return <Scanner onCode={(path) => {
    const url = new URL(path, location.origin)
    const challenge = url.searchParams.get('q')
    if (url.pathname !== `/c/${link.id}` || !challenge) return false
    setOn(false)
    onChallenge(challenge)
    return true
  }} />
}
function PinInput() {
  return <Input label="Code on the screen" name="pin" inputMode="numeric" autoComplete="off" pattern="\s*[0-9 ]{6,8}\s*" title="Six digits" required maxLength={8} className="text-center font-display text-2xl tracking-[0.3em] sm:text-2xl" />
}

const SOURCE = { session: '/attendance/sessions/', event: '/events/', queue: '/queues/' }
const PAGES = { session: '/app/sessions/', event: '/app/events/', queue: '/app/queues/' }

function SignedIn(link: CheckInLink) {
  const { organization } = useSession()
  // Someone with an account elsewhere is a visitor here
  if (!organization) return <Visitor {...link} signedIn />
  if (!may(organization, 'ATTENDANCE_CHECK_IN')) {
    return <Frame><Heading over={organization.name} title="You manage this organization">Members check in here. As a manager, you can record people yourself or show them the code.</Heading><ButtonLink size="lg" href={PAGES[link.kind] + link.id}>Open it</ButtonLink></Frame>
  }
  return <Member {...link} />
}

function Member(link: CheckInLink) {
  const { kind, id } = link
  const { user, organization } = useSession()
  const subject = useGet<AttendanceSession | Event | Queue>(SOURCE[kind] + id)
  const records = useGet<Page<AttendanceRecord>>(kind === 'session' ? '/attendance/records/me?size=50' : null)
  const { send, busy } = useSend()
  const toast = useToast()
  const [challengeId, setChallengeId] = useState(link.challengeId)
  const [progress, setProgress] = useState<PresenceProgress>()
  const [working, setWorking] = useState(false)
  const [done, setDone] = useState(false)
  const organizationId = organization!.id
  const mine = records.data?.items.find((r) => r.attendanceSessionId === id && r.checkedInAt)

  /** Hands over whatever proof there is, asks for the rest, and checks in once nothing is missing. */
  async function go(pin?: string, scanned?: string) {
    if (working) return
    setWorking(true)
    let at = progress
    try {
      if (subject.data?.presencePolicyId) {
        at ??= (await request<PresenceProgress>('POST', '/presence/sessions', { policyId: subject.data.presencePolicyId, contextId: id }, organizationId)).data
        const verify = async (type: Factor, evidence: object) => {
          at = (await request<PresenceProgress>('POST', `/presence/sessions/${at!.session.id}/verify`, { type, ...evidence }, organizationId)).data
        }
        const code = scanned ?? challengeId
        if (at.remaining.includes('QR') && code) await verify('QR', { challengeId: code })
        if (at.remaining.includes('PIN') && pin) await verify('PIN', { pin: pin.replace(/\s/g, '') })
        // Last, so nobody shares their location for a code that turns out to be wrong
        if (at.remaining.length === 1 && at.remaining[0] === 'GPS') {
          const here = await locate()
          await verify('GPS', { latitude: here.latitude, longitude: here.longitude, accuracyMeters: here.accuracy })
        }
        setProgress(at)
        if (at.remaining.length) return
      }
      const outcome = await send('POST', `${SOURCE[kind]}${id}/${kind === 'queue' ? 'join' : 'check-in'}`, undefined, { quiet: true, quietErrors: true })
      if (outcome.ok || outcome.error.code === 'ALREADY_CHECKED_IN' || outcome.error.code === 'USER_ALREADY_IN_QUEUE') setDone(true)
      else throw outcome.error
    } catch (e) {
      const code = e instanceof ApiError ? e.code : ''
      if (code === 'INVALID_QR_CHALLENGE') setChallengeId(undefined)
      setProgress(['PRESENCE_SESSION_EXPIRED', 'PRESENCE_SESSION_NOT_FOUND', 'INVALID_STATE', 'PRESENCE_REQUIRED'].includes(code) ? undefined : at)
      toast(e instanceof Error ? e.message : 'Something went wrong. Please try again.', true)
    } finally {
      setWorking(false)
    }
  }

  if (done || mine) {
    return (
      <Frame>
        <Done title={kind === 'queue' ? 'You are in the queue' : 'You are checked in'}>{subject.data?.name}{mine?.checkedInAt && `, ${time(mine.checkedInAt)}`}{mine?.status === 'LATE' && '. Marked as late.'}</Done>
        {kind === 'session' && <Children sessionId={id} />}
        <ButtonLink look={kind === 'queue' ? 'primary' : 'outline'} size="lg" className="mt-3 w-full" href={kind === 'queue' ? PAGES.queue + id : '/app'}>{kind === 'queue' ? 'See your place' : 'Go to Attendaly'}</ButtonLink>
      </Frame>
    )
  }
  return (
    <Frame><Loaded query={subject}>{(s) => {
      if (s.status !== 'OPEN') return <><Heading over={organization!.name} title={s.name}>{kind === 'queue' ? 'This queue is not taking new people right now.' : 'Check-in is not open right now.'}</Heading><ButtonLink look="outline" size="lg" href={PAGES[kind] + id}>See the details</ButtonLink></>
      const left = progress?.remaining ?? []
      const askPin = left.includes('PIN')
      const askScan = left.includes('QR') && (!challengeId || progress!.passed.length > 0)
      return (
        <>
          <Heading over={organization!.name} title={s.name}>You are signed in as {user.firstName} {user.lastName}.</Heading>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void go(fields(e.currentTarget).pin) }}>
            {askPin && <PinInput />}
            {(!askScan || askPin) && <Button type="submit" size="lg" busy={working || busy} className="w-full">{kind === 'queue' ? 'Join the queue' : 'Check in'}</Button>}
            {askScan && <ScanAgain link={link} onChallenge={(code) => { setChallengeId(code); void go(undefined, code) }} />}
          </form>
          {left.length > 0 && left.every((f) => f === 'GPS') && <p className="mt-4 text-center text-[13px] text-zinc-500">Your location is checked once and not kept.</p>}
        </>
      )
    }}</Loaded></Frame>
  )
}

/** Parents check their children in right after themselves. */
function Children({ sessionId }: { sessionId: string }) {
  const [names, setNames] = useState<string[] | null>(null)
  const [added, setAdded] = useState<AddedGuests>()
  const notice = useGet<ConsentNotice>(names ? '/attendance/consent-notice' : null)
  const { send, busy } = useSend()
  if (added) return added.pickupCode ? <PickupCode code={added.pickupCode} /> : <p className="text-center text-sm font-medium">Your children are checked in.</p>
  if (!names) return <Button look="outline" size="lg" className="w-full" onClick={() => setNames([''])}>I brought children</Button>
  return (
    <Card className="p-5">
      <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const r = await send<AddedGuests>('POST', `/attendance/sessions/${sessionId}/children`, { children: names.map((n) => n.trim()), consent: true }, { quiet: true }); if (r.ok) setAdded(r.data) }}>
        <ChildNames names={names} onChange={setNames} required />
        <Loaded query={notice}>{({ text }) => <Check required label="I agree, as their parent or guardian" hint={text} />}</Loaded>
        <Button type="submit" busy={busy} disabled={!notice.data} className="w-full">Check them in</Button>
      </form>
    </Card>
  )
}

function Visitor({ signedIn, ...link }: CheckInLink & { signedIn?: boolean }) {
  const session = useGet<GuestSession>(link.kind === 'session' ? `/guest/sessions/${link.id}` : null)
  const back = checkInPath(link.kind, link.id, link.organizationId ?? '', link.challengeId)
  const signIn = !signedIn && <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">Have an account? <Link className="font-medium text-brand-700 hover:underline dark:text-brand-300" href={`/login?next=${encodeURIComponent(back)}`}>Sign in to check in</Link></p>
  if (link.kind !== 'session' || (session.error instanceof ApiError && session.error.status === 404)) {
    return (
      <Frame>
        {signedIn ? <><Heading title="This is for members">You are not part of this organization, or this is not open right now.</Heading><ButtonLink size="lg" href="/welcome">Join with a code</ButtonLink></>
          : <><Heading title="Sign in to check in">This is for members, or it is not open to visitors right now.</Heading><ButtonLink size="lg" href={`/login?next=${encodeURIComponent(back)}`}>Sign in</ButtonLink></>}
      </Frame>
    )
  }
  return <Frame><Loaded query={session}>{(s) => <VisitorForm link={link} session={s} footer={signIn} />}</Loaded></Frame>
}

function VisitorForm({ link, session, footer }: { link: CheckInLink; session: GuestSession; footer: ReactNode }) {
  const { send, busy } = useSend()
  const toast = useToast()
  const [requestId] = useState(newId) // the same for every retry, so nobody is counted twice
  const [challengeId, setChallengeId] = useState(link.challengeId)
  const [children, setChildren] = useState<string[]>([])
  const [locating, setLocating] = useState(false)
  const [receipt, setReceipt] = useState<GuestReceipt>()
  const { scan, type, either, location: near } = session.methods ?? { scan: false, type: false, either: false, location: false }
  const needsScan = scan && !challengeId
  const needsPin = type && (!either || needsScan)

  if (receipt) {
    return (
      <>
        <Done title="You are checked in">Welcome to {session.organizationName}.</Done>
        {receipt.pickupCode && <PickupCode code={receipt.pickupCode} />}
        <p className="mt-5 text-center text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">This device remembers your visit, so you can <Link className="font-medium text-brand-700 underline dark:text-brand-300" href="/visits">see it or delete your details</Link> at any time.</p>
      </>
    )
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { name, phone, firstVisit, pin } = fields(event.currentTarget)
    let here: GeolocationCoordinates | undefined
    if (near) {
      setLocating(true)
      try { here = await locate() } catch (e) { return toast((e as Error).message, true) } finally { setLocating(false) }
    }
    const usePin = needsPin && !!pin
    const outcome = await send<GuestReceipt>('POST', `/guest/sessions/${link.id}/check-in`, {
      requestId, name, phone, children: children.length ? children.map((c) => c.trim()) : undefined, firstVisit: !!firstVisit, consent: true,
      evidence: { challengeId: either && usePin ? undefined : challengeId, pin: usePin ? pin!.replace(/\s/g, '') : undefined, latitude: here?.latitude, longitude: here?.longitude, accuracyMeters: here?.accuracy },
    }, { quiet: true })
    if (outcome.ok) {
      rememberVisit({ sessionId: link.id, organizationName: session.organizationName, sessionName: session.sessionName, at: new Date().toISOString(), ...outcome.data })
      setReceipt(outcome.data)
    } else if (outcome.error.code === 'INVALID_QR_CHALLENGE') setChallengeId(undefined)
  }
  return (
    <>
      <Heading over={session.organizationName} title={session.sessionName}>Welcome. Tell us who you are to check in, no account needed.</Heading>
      <form className="space-y-4" onSubmit={(e) => void submit(e)}>
        <Input label="Your name" name="name" required maxLength={100} autoComplete="name" />
        <Input label="Phone (optional)" name="phone" {...PHONE} />
        <ChildNames names={children} onChange={setChildren} />
        <Check name="firstVisit" label="This is my first visit" />
        <Check required label="I agree" hint={session.consent.text} />
        {needsPin && <PinInput />}
        {needsScan && <ScanAgain link={link} onChallenge={(code) => { setChallengeId(code); toast('Got it. Now check in.') }} />}
        <Button type="submit" size="lg" busy={busy || locating} disabled={needsScan && !either} className="w-full">Check in</Button>
        {near && <p className="text-center text-[13px] text-zinc-500">Your location is checked once and not kept.</p>}
      </form>
      {footer}
    </>
  )
}
