'use client'

import { Baby, CalendarClock, ChevronRight, ClipboardCheck, FileText, MonitorUp, Pencil, Plus, Trash2, UserPlus, UserRound } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useState } from 'react'
import { Combobox } from '@/components/combobox'
import { PlacePicker, RulePicker } from '@/components/pickers'
import { useAll, useGet, useOrganization, useSend, useSession } from '@/components/session'
import { Avatar, Badge, Button, ButtonLink, Card, CardTitle, Check, Confirm, Dialog, DialogActions, Empty, fields, IconButton, Input, Loaded, PageTitle, Pager, Rows, Select, Status, Tabs } from '@/components/ui'
import type { Page } from '@/lib/api'
import { checkInPath, describe, methodsOf } from '@/lib/check-in'
import { dateTime, fromInput, fullName, time, toInput, words } from '@/lib/format'
import type { AttendanceRecord, AttendanceSession, AttendanceStatus, Guest, Location, Membership, Policy, WithUser } from '@/lib/types'
import { AddGuest, PickupDesk } from './door'

export function SessionRow({ session: s }: { session: AttendanceSession }) {
  return (
    <li>
      <Link href={`/app/sessions/${s.id}`} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
        <span className="grid w-11 shrink-0 text-center"><span className="font-display text-xl leading-none font-semibold">{new Date(s.startsAt).getDate()}</span><span className="mt-1 text-xs text-zinc-500">{new Date(s.startsAt).toLocaleDateString('en-GB', { month: 'short' })}</span></span>
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{s.name}</span><span className="block text-[13px] text-zinc-500 dark:text-zinc-400">{time(s.startsAt)} to {time(s.endsAt)}{s.weeklyScheduleId ? ', weekly' : ''}</span></span>
        <Status value={s.status} /><ChevronRight className="size-4 shrink-0 text-zinc-400" />
      </Link>
    </li>
  )
}

export function Sessions() {
  const { can } = useOrganization()
  const manages = can('ATTENDANCE_MANAGE')
  const [page, setPage] = useState(0)
  const [creating, setCreating] = useState(false)
  const sessions = useGet<Page<AttendanceSession>>(`/attendance/sessions?size=20&page=${page}`)
  return (
    <>
      <PageTitle title="Attendance" hint="Services, classes and meetings people check in to.">
        {manages && <><ButtonLink look="outline" href="/app/weekly"><CalendarClock className="size-4" />Weekly sessions</ButtonLink><Button onClick={() => setCreating(true)}><Plus className="size-4" />New session</Button></>}
      </PageTitle>
      <Card>
        <Loaded query={sessions}>{({ items, hasNext }) => items.length || page ? <><Rows>{items.map((s) => <SessionRow key={s.id} session={s} />)}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></>
          : <Empty icon={ClipboardCheck} title="No sessions yet" action={manages && <Button onClick={() => setCreating(true)}>Create the first one</Button>}>{manages ? 'A session is one service, class or meeting.' : 'New sessions show up here.'}</Empty>}</Loaded>
      </Card>
      {creating && <NewSession onClose={() => setCreating(false)} />}
    </>
  )
}

/** Guests can only check in when they have something to prove, so that choice follows from the rule. */
export function GuestOptions({ rule, guests, pickup }: { rule: boolean; guests: boolean; pickup: boolean }) {
  return (
    <div className="space-y-2.5">
      <Check key={String(rule)} name="guestCheckIn" defaultChecked={guests && rule} disabled={!rule} label="Visitors can check themselves in" hint={rule ? 'No account needed. They agree to how you use their details first.' : 'Choose how people prove they are there first.'} />
      <Check name="childPickup" defaultChecked={pickup} label="Use child pickup codes" hint="Each family gets a code, and children leave only with whoever knows it." />
    </div>
  )
}

function NewSession({ onClose }: { onClose: () => void }) {
  const { send, busy } = useSend()
  const [rule, setRule] = useState('')
  const start = new Date(Math.ceil(Date.now() / 1_800_000) * 1_800_000)
  return (
    <Dialog title="New session" onClose={onClose}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault()
        const { startsAt = '', endsAt = '', late, guestCheckIn, childPickup, ...rest } = fields(e.currentTarget)
        const lateAfter = late ? new Date(new Date(startsAt).getTime() + Number(late) * 60_000).toISOString() : undefined
        if ((await send('POST', '/attendance/sessions', { ...rest, startsAt: fromInput(startsAt), endsAt: fromInput(endsAt), lateAfter, guestCheckIn: !!guestCheckIn, childPickup: !!childPickup })).ok) onClose()
      }}>
        <Input label="Name" name="name" required maxLength={200} autoFocus />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Starts" name="startsAt" type="datetime-local" required defaultValue={toInput(start)} />
          <Input label="Ends" name="endsAt" type="datetime-local" required defaultValue={toInput(new Date(start.getTime() + 7_200_000))} />
        </div>
        <Input label="Late after (minutes)" name="late" type="number" min={0} max={1440} hint="Leave empty if nobody counts as late." />
        <RulePicker value={rule} onChange={(e) => setRule(e.target.value)} />
        <PlacePicker />
        <GuestOptions rule={!!rule} guests={false} pickup={false} />
        <DialogActions onClose={onClose} busy={busy}>Create session</DialogActions>
      </form>
    </Dialog>
  )
}

type Tab = 'members' | 'guests' | 'pickup'

export function SessionDetail() {
  const { id } = useParams<{ id: string }>()
  const { organization, showsCodes, takesPart, can } = useOrganization()
  const manages = can('ATTENDANCE_MANAGE')
  const session = useGet<AttendanceSession>(`/attendance/sessions/${id}`, { every: 15_000 })
  const rules = useAll<Policy>('/presence/policies')
  const places = useAll<Location>('/locations')
  const [tab, setTab] = useState<Tab>(manages ? 'members' : 'guests')
  const tabs: [Tab, string][] = [...(manages ? [['members', 'Members'] as [Tab, string]] : []), ['guests', 'Visitors and children'], ...(session.data?.childPickup ? [['pickup', 'Pickup'] as [Tab, string]] : [])]
  return (
    <Loaded query={session}>{(s) => {
      const rule = rules.data?.find((r) => r.id === s.presencePolicyId)
      const place = places.data?.find((p) => p.id === s.locationId)
      return (
        <>
          <PageTitle back={{ href: '/app/sessions', label: 'Attendance' }} title={s.name} hint={<>
            {dateTime(s.startsAt)} to {time(s.endsAt)}{place && ` at ${place.name}`}. {rule ? `${describe(methodsOf(rule))}.` : !s.presencePolicyId && 'No proof needed.'}{s.lateAfter && ` Late after ${time(s.lateAfter)}.`}
            {s.status === 'SCHEDULED' && s.opensAt && ` Opens by itself at ${time(s.opensAt)}.`}{s.status === 'OPEN' && s.closesAt && ` Closes by itself at ${time(s.closesAt)}.`}
          </>}><Status value={s.status} /></PageTitle>
          <div className="flex flex-wrap gap-2">
            {showsCodes && s.status === 'OPEN' && s.presencePolicyId && <ButtonLink href={`/display/session/${s.id}`}><MonitorUp className="size-4" />Show the code</ButtonLink>}
            {manages && <Lifecycle session={s} />}
            {can('REPORT_VIEW') && s.status !== 'SCHEDULED' && <ButtonLink look="ghost" href={`/app/reports?occasion=${s.id}`}><FileText className="size-4" />Report</ButtonLink>}
          </div>
          {takesPart && <MyAttendance session={s} link={checkInPath('session', s.id, organization.id)} />}
          {can('GUEST_ASSIST') && <>
            {tabs.length > 1 && <Tabs value={tab} options={tabs} onChange={setTab} />}
            {tab === 'members' && manages && <Members session={s} />}
            {tab === 'guests' && <Guests session={s} />}
            {tab === 'pickup' && <PickupDesk session={s} />}
          </>}
        </>
      )
    }}</Loaded>
  )
}

function Lifecycle({ session: s }: { session: AttendanceSession }) {
  const { send, busy } = useSend()
  const [asking, setAsking] = useState<'complete' | 'cancel' | null>(null)
  const move = async (step: string) => { if ((await send('POST', `/attendance/sessions/${s.id}/${step}`)).ok) setAsking(null) }
  return (
    <>
      {s.status === 'SCHEDULED' && <Button disabled={busy} onClick={() => void move('open')}>Open now</Button>}
      {s.status === 'CLOSED' && <Button look="outline" disabled={busy} onClick={() => void move('open')}>Open again</Button>}
      {s.status === 'OPEN' && <Button look="outline" disabled={busy} onClick={() => void move('close')}>Close check-in</Button>}
      {s.status === 'CLOSED' && <Button look="outline" disabled={busy} onClick={() => setAsking('complete')}>Mark as finished</Button>}
      {(s.status === 'SCHEDULED' || s.status === 'OPEN') && <Button look="ghost" disabled={busy} onClick={() => setAsking('cancel')}>Cancel session</Button>}
      {asking === 'cancel' && <Confirm title="Cancel this session?" action="Cancel session" busy={busy} onClose={() => setAsking(null)} onConfirm={() => void move('cancel')}>Nobody will be able to check in, and it cannot be opened again.{s.weeklyScheduleId && ' Other weeks are not affected.'}</Confirm>}
      {asking === 'complete' && <Confirm title="Mark as finished?" action="Mark as finished" busy={busy} onClose={() => setAsking(null)} onConfirm={() => void move('complete')}>It cannot be opened again afterwards.</Confirm>}
    </>
  )
}

function MyAttendance({ session: s, link }: { session: AttendanceSession; link: string }) {
  const records = useGet<Page<AttendanceRecord>>('/attendance/records/me?size=100')
  const { send, busy } = useSend()
  const mine = records.data?.items.find((r) => r.attendanceSessionId === s.id)
  return (
    <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
      <div>
        <h2 className="text-[15px] font-semibold">Your attendance</h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{mine?.checkedInAt ? `Checked in at ${time(mine.checkedInAt)}${mine.checkedOutAt ? `, out at ${time(mine.checkedOutAt)}` : ''}.` : mine ? 'Recorded by a manager.' : s.status === 'OPEN' ? 'You have not checked in yet.' : s.status === 'SCHEDULED' ? 'Check-in has not opened yet.' : 'You did not check in.'}</p>
      </div>
      {mine ? <span className="flex items-center gap-3"><Status value={mine.status} />{mine.checkedInAt && !mine.checkedOutAt && s.status === 'OPEN' && <Button look="outline" size="sm" busy={busy} onClick={() => void send('POST', `/attendance/sessions/${s.id}/check-out`)}>Check out</Button>}</span>
        : s.status === 'OPEN' && <ButtonLink href={link}>Check in</ButtonLink>}
    </Card>
  )
}

function Members({ session }: { session: AttendanceSession }) {
  const [page, setPage] = useState(0)
  const [marking, setMarking] = useState<{ userId?: string; status?: AttendanceStatus } | null>(null)
  const records = useGet<Page<WithUser<AttendanceRecord>>>(`/attendance/sessions/${session.id}/records?size=50&page=${page}`, { every: session.status === 'OPEN' ? 5_000 : undefined })
  return (
    <Card>
      <CardTitle title="Members" hint={session.status === 'OPEN' ? 'Updates as people arrive.' : undefined}><Button look="outline" size="sm" onClick={() => setMarking({})}><UserPlus className="size-4" />Record someone</Button></CardTitle>
      <Loaded query={records}>{({ items, hasNext }) => items.length || page ? (
        <div className="mt-3"><Rows>{items.map(({ user, details: r }) => (
          <li key={r.id} className="flex items-center gap-3 px-5 py-3">
            <Avatar name={fullName(user)} src={user?.pictureUrl} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{fullName(user)}</p><p className="text-[13px] text-zinc-500">{r.checkedInAt ? `In at ${time(r.checkedInAt)}` : 'Recorded by a manager'}{r.checkedOutAt && `, out at ${time(r.checkedOutAt)}`}</p></div>
            <Status value={r.status} />{user && <IconButton label={`Change ${fullName(user)}`} icon={Pencil} onClick={() => setMarking({ userId: r.userId, status: r.status })} />}
          </li>
        ))}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></div>
      ) : <Empty icon={ClipboardCheck} title="Nobody has checked in yet" />}</Loaded>
      {marking && <Mark session={session} {...marking} onClose={() => setMarking(null)} />}
    </Card>
  )
}

function Mark({ session, userId, status, onClose }: { session: AttendanceSession; userId?: string; status?: AttendanceStatus; onClose: () => void }) {
  const { organization } = useOrganization()
  const people = useAll<WithUser<Membership>>(`/organizations/${organization.id}/members`)
  const { send, busy } = useSend()
  return (
    <Dialog title="Record attendance" hint="For someone who could not check in. The activity log will show it was you." onClose={onClose}>
      <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const f = fields(e.currentTarget); if ((await send('PUT', `/attendance/sessions/${session.id}/records/${userId ?? f.person}`, { status: f.status })).ok) onClose() }}>
        <Loaded query={people}>{(list) => <Combobox label="Person" name="person" required defaultValue={userId} disabled={!!userId} placeholder="Start typing a name"
          options={list.map(({ user, details }) => ({ value: details.userId, label: fullName(user), detail: user?.email }))} />}</Loaded>
        <Select label="Attendance" name="status" defaultValue={status ?? 'PRESENT'}>{['PRESENT', 'LATE', 'EXCUSED', 'ABSENT'].map((v) => <option key={v} value={v}>{words(v)}</option>)}</Select>
        <DialogActions onClose={onClose} busy={busy}>Save</DialogActions>
      </form>
    </Dialog>
  )
}

function Guests({ session }: { session: AttendanceSession }) {
  const { can } = useOrganization()
  const manages = can('ATTENDANCE_MANAGE')
  const [page, setPage] = useState(0)
  const [adding, setAdding] = useState(false)
  const guests = useGet<Page<Guest>>(`/attendance/sessions/${session.id}/guests?size=50&page=${page}`, { every: session.status === 'OPEN' ? 5_000 : undefined })
  return (
    <Card>
      <CardTitle title="Visitors and children">{session.status === 'OPEN' && <Button size="sm" onClick={() => setAdding(true)}><UserPlus className="size-4" />Add someone</Button>}</CardTitle>
      <Loaded query={guests}>{({ items, hasNext }) => items.length || page ? <div className="mt-3"><Rows>{items.map((g) => <GuestRow key={g.id} guest={g} canErase={manages} />)}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></div>
        : <Empty icon={UserRound} title="No visitors or children yet">{session.guestCheckIn ? 'Visitors can scan the code themselves, or you can add them here.' : 'Add them here as they arrive.'}</Empty>}</Loaded>
      {adding && <AddGuest session={session} onClose={() => setAdding(false)} />}
    </Card>
  )
}

export function GuestRow({ guest: g, canErase, when }: { guest: Guest; canErase: boolean; when?: boolean }) {
  const { send, busy } = useSend()
  const [asking, setAsking] = useState(false)
  const child = g.kind === 'CHILD'
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-800">{child ? <Baby className="size-4" /> : <UserRound className="size-4" />}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{g.name}</p>
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">{child ? 'Child' : 'Visitor'}, {when ? dateTime(g.checkedInAt) : `in at ${time(g.checkedInAt)}`}{g.phone && <>, <a className="font-medium text-brand-700 hover:underline dark:text-brand-300" href={`tel:${g.phone}`}>{g.phone}</a></>}</p>
      </div>
      <span className="flex flex-wrap justify-end gap-1.5">
        {g.firstVisit && <Badge tone="brand">First visit</Badge>}{g.status === 'LATE' && <Status value="LATE" />}
        {g.pickedUpAt ? <Badge>Left {time(g.pickedUpAt)}</Badge> : g.usesPickupCode && <Badge tone="warm">Waiting</Badge>}
      </span>
      {canErase && <IconButton label={`Delete ${g.name}`} icon={Trash2} onClick={() => setAsking(true)} />}
      {asking && <Confirm title={`Delete ${g.name}?`} action="Delete for good" busy={busy} onClose={() => setAsking(false)} onConfirm={async () => { if ((await send('DELETE', `/attendance/guests/${g.id}`)).ok) setAsking(false) }}>
        This removes their details{!child && ', and those of any children they brought,'} for good. It cannot be undone.</Confirm>}
    </li>
  )
}
