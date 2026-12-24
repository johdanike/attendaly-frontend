'use client'

import { Activity, Baby, History, Trash2, UserRound } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { PickupCode } from './door'
import { GuestRow } from './sessions'
import { useToast } from '@/components/providers'
import { useAll, useGet, useSend, useSession, useOrganization } from '@/components/session'
import { ThemeButton } from '@/components/shell'
import { Avatar, Button, Card, CardTitle, Confirm, Empty, fields, IconButton, Input, Loaded, PageTitle, Pager, Rows, Select, Status, Tabs } from '@/components/ui'
import type { Page } from '@/lib/api'
import { date, dateTime, fullName, time, words } from '@/lib/format'
import { squarePicture } from '@/lib/picture'
import { pushState, turnOffPush, turnOnPush, type PushState } from '@/lib/push'
import type { AttendanceRecord, AttendanceSession, AuditRecord, Child, Guest, Membership, WithUser } from '@/lib/types'
import { ORGANIZATION_TYPES } from './welcome'

export function MyHistory() {
  const [page, setPage] = useState(0)
  const records = useGet<Page<AttendanceRecord>>(`/attendance/records/me?size=30&page=${page}`)
  const sessions = useAll<AttendanceSession>('/attendance/sessions')
  return (
    <>
      <PageTitle title="My attendance" hint="Every time you were here." />
      <Card><Loaded query={records}>{({ items, hasNext }) => items.length || page ? <><Rows>{items.map((r) => {
        const session = sessions.data?.find((s) => s.id === r.attendanceSessionId)
        return <li key={r.id} className="flex items-center gap-3 px-5 py-4"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{session?.name ?? 'Session'}</p><p className="text-[13px] text-zinc-500">{dateTime(r.checkedInAt ?? session?.startsAt ?? r.createdAt)}{r.checkedOutAt && `, out at ${time(r.checkedOutAt)}`}</p></div><Status value={r.status} /></li>
      })}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></> : <Empty icon={History} title="Nothing recorded yet">Your check-ins will be listed here.</Empty>}</Loaded></Card>
    </>
  )
}

export function Family() {
  const children = useGet<Child[]>('/attendance/children', { every: 15_000 })
  const { send, busy } = useSend()
  const [deleting, setDeleting] = useState<Child | null>(null)
  return (
    <>
      <PageTitle title="My children" hint="Check in first, then add your children." />
      <Loaded query={children}>{(list) => {
        const code = list.find((c) => c.pickupCode)?.pickupCode
        return <>
          {code && <PickupCode code={code} />}
          <Card>{list.length ? <Rows>{list.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-5 py-4"><Baby className="size-5 text-brand-600 dark:text-brand-300" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{c.name}</p><p className="text-[13px] text-zinc-500">{c.pickupCode ? 'Waiting to be collected' : c.pickedUpAt ? `Collected ${dateTime(c.pickedUpAt)}` : `Last here ${dateTime(c.lastCheckedInAt)}`}</p></div><IconButton label={`Delete ${c.name}`} icon={Trash2} onClick={() => setDeleting(c)} /></li>
          ))}</Rows> : <Empty icon={Baby} title="No children yet">They appear here after you check them in.</Empty>}</Card>
        </>
      }}</Loaded>
      {deleting && <Confirm title={`Delete ${deleting.name}?`} action="Delete for good" busy={busy} onClose={() => setDeleting(null)} onConfirm={async () => { if ((await send('DELETE', `/attendance/children/${deleting.id}`)).ok) setDeleting(null) }}>This removes your child's details and past visits here for good. It cannot be undone.</Confirm>}
    </>
  )
}

export function Visitors() {
  const [page, setPage] = useState(0)
  const [only, setOnly] = useState<'all' | 'first'>('all')
  const guests = useGet<Page<Guest>>(`/attendance/guests?firstVisitsOnly=${only === 'first'}&size=50&page=${page}`)
  return (
    <>
      <PageTitle title="Visitors" hint="From every session. Their details are deleted automatically when no longer needed."><Tabs value={only} options={[['all', 'Everyone'], ['first', 'First visits']]} onChange={(v) => { setOnly(v); setPage(0) }} /></PageTitle>
      <Card><Loaded query={guests}>{({ items, hasNext }) => items.length || page ? <><Rows>{items.map((g) => <GuestRow key={g.id} guest={g} canErase when />)}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></> : <Empty icon={UserRound} title="No visitors yet">Turn on visitor check-in for a session to welcome them.</Empty>}</Loaded></Card>
    </>
  )
}

export function ActivityLog() {
  const { organization } = useOrganization()
  const [page, setPage] = useState(0)
  const records = useGet<Page<AuditRecord>>(`/audit/records?size=50&page=${page}`)
  const people = useAll<WithUser<Membership>>(`/organizations/${organization.id}/members`)
  return (
    <>
      <PageTitle title="Activity log" hint="Who did what, and when. Nobody can change it." />
      <Card><Loaded query={records}>{({ items, hasNext }) => items.length || page ? <><Rows>{items.map((r) => {
        const who = people.data?.find((p) => p.details.userId === r.actorId)
        return <li key={r.id} className="flex items-center gap-4 px-5 py-3.5"><Activity className="size-4 shrink-0 text-zinc-400" /><div className="min-w-0 flex-1"><p className="text-sm font-medium">{words(r.action)}</p><p className="text-[13px] text-zinc-500">{who ? fullName(who.user) : r.actorId ? 'Someone who has left' : 'Automatic, or a visitor'}</p></div><time dateTime={r.occurredAt} className="text-right text-[13px] text-zinc-500">{dateTime(r.occurredAt)}</time></li>
      })}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></> : <Empty icon={Activity} title="Nothing yet" />}</Loaded></Card>
    </>
  )
}

function MyPicture() {
  const { user } = useSession()
  const { send, busy } = useSend()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [preparing, setPreparing] = useState(false)
  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so the same file can be chosen again
    if (!file) return
    setPreparing(true)
    try {
      await send('PUT', '/users/me/picture', await squarePicture(file))
    } catch {
      toast('That file could not be read. Choose a photo.', true)
    } finally {
      setPreparing(false)
    }
  }
  return (
    <div className="flex items-center gap-5 p-5">
      <Avatar large name={fullName(user)} src={user.pictureUrl} />
      <div className="flex flex-wrap gap-2">
        <input ref={input} type="file" accept="image/*" aria-label="Choose a picture" className="sr-only" tabIndex={-1} onChange={(e) => void choose(e)} />
        <Button look="outline" busy={busy || preparing} onClick={() => input.current?.click()}>{user.pictureUrl ? 'Change' : 'Add a picture'}</Button>
        {user.pictureUrl && <Button look="ghost" disabled={busy || preparing} onClick={() => void send('DELETE', '/users/me/picture')}>Remove</Button>}
      </div>
    </div>
  )
}

/** Hidden while the backend has no keys for it. */
function DeviceNotifications() {
  const { user } = useSession()
  const settings = useGet<{ publicKey?: string }>('/notifications/push')
  const toast = useToast()
  const [state, setState] = useState<PushState>()
  const [busy, setBusy] = useState(false)
  useEffect(() => { void pushState(user.id).then(setState) }, [user.id])
  const key = settings.data?.publicKey
  if (!key || !state) return null
  async function change() {
    setBusy(true)
    try {
      if (state === 'on') { await turnOffPush(); setState('off') } else setState(await turnOnPush(user.id, key!))
    } catch {
      toast('Notifications could not be turned on. Please try again.', true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card><CardTitle title="Notifications" hint="Know when it is your turn, even with Attendaly closed." /><div className="p-5">
      {state === 'unsupported' ? <p className="text-sm text-zinc-500 dark:text-zinc-400">On an iPhone, first add Attendaly to your Home Screen and open it from there.</p>
        : state === 'blocked' ? <p className="text-sm text-zinc-500 dark:text-zinc-400">They are blocked for this site. Allow them in your browser&apos;s settings, then come back.</p>
        : <Button look={state === 'on' ? 'outline' : 'primary'} busy={busy} onClick={() => void change()}>{state === 'on' ? 'Turn off on this device' : 'Turn on for this device'}</Button>}
    </div></Card>
  )
}

export function SettingsPage() {
  const { user, leave } = useSession()
  const { organization, can } = useOrganization()
  const manages = can('ORGANIZATION_UPDATE')
  const { send, busy } = useSend()
  const toast = useToast()
  const [asking, setAsking] = useState<'leave' | 'close' | null>(null)
  return (
    <>
      <PageTitle title="Settings" hint={`${user.email}, since ${date(user.createdAt)}.`}><ThemeButton /><Button look="outline" onClick={() => void leave()}>Sign out</Button></PageTitle>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card><CardTitle title="Your picture" hint="People in your organizations see it." /><MyPicture /></Card>
        <DeviceNotifications />
        <Card><CardTitle title="Your name" /><form className="space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); void send('PUT', '/users/me', fields(e.currentTarget)) }}>
          <Input label="First name" name="firstName" required maxLength={100} defaultValue={user.firstName} autoComplete="given-name" /><Input label="Last name" name="lastName" required maxLength={100} defaultValue={user.lastName} autoComplete="family-name" /><Button type="submit" busy={busy}>Save name</Button>
        </form></Card>
        <Card><CardTitle title="Password" hint="Changing it signs you out everywhere." /><form className="space-y-4 p-5" onSubmit={async (e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          if ((await send('PUT', '/users/me/password', { currentPassword: data.get('current'), newPassword: data.get('new') })).ok) void leave()
        }}><Input label="Current password" name="current" type="password" required maxLength={200} autoComplete="current-password" /><Input label="New password" name="new" type="password" required minLength={8} maxLength={72} autoComplete="new-password" hint="At least 8 characters." /><Button type="submit" busy={busy}>Change password</Button></form></Card>
        {manages && <Card><CardTitle title="Organization" /><form className="space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); void send('PUT', `/organizations/${organization.id}`, fields(e.currentTarget)) }}>
          <Input label="Name" name="name" required maxLength={200} defaultValue={organization.name} /><Select label="Type" name="type" defaultValue={organization.type}>{ORGANIZATION_TYPES.map((t) => <option key={t} value={t}>{words(t)}</option>)}</Select><Button type="submit" busy={busy}>Save organization</Button>
        </form></Card>}
        <Card><CardTitle title="Leaving" /><div className="space-y-3 p-5"><Button look="outline" className="w-full" onClick={() => setAsking('leave')}>Leave {organization.name}</Button><Button look="danger" className="w-full" onClick={() => setAsking('close')}>Close my account</Button></div></Card>
      </div>
      {asking === 'leave' && <Confirm title={`Leave ${organization.name}?`} action="Leave" busy={busy} onClose={() => setAsking(null)} onConfirm={async () => { if ((await send('DELETE', `/organizations/${organization.id}/members/${user.id}`, undefined, { quiet: true })).ok) { setAsking(null); toast(`You have left ${organization.name}.`) } }}>You need a new invitation or code to come back.</Confirm>}
      {asking === 'close' && <Confirm title="Close your account?" action="Close my account" busy={busy} onClose={() => setAsking(null)} onConfirm={async () => { if ((await send('DELETE', '/users/me')).ok) void leave() }}>You leave every organization and cannot sign in again. Your children's details are deleted. This cannot be undone.</Confirm>}
    </>
  )
}
