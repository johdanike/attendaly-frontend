'use client'

import { Building2, CircleCheck, RotateCw, Search, Users } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { DailyChart, everyDay } from '@/components/daily-chart'
import { useGet, useSend } from '@/components/session'
import { Avatar, Badge, Button, Card, CardTitle, Confirm, Dialog, Empty, Failure, Input, Loaded, Loading, PageTitle, Pager, Rows, Status, Tabs } from '@/components/ui'
import type { Page } from '@/lib/api'
import { date, dateTime, fullName, words } from '@/lib/format'
import type { Analytics, EventBacklog, FailedEvent, OrganizationStatistics, PlatformAnalytics, PlatformOrganization, PlatformOrganizationDetails, PlatformUser, UserStatistics } from '@/lib/types'

const RANGES: [string, string][] = [['7', '7 days'], ['30', '30 days'], ['90', '90 days']]
const isoDay = (at: number) => new Date(at).toISOString().slice(0, 10)
const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`

function usePeriod() {
  const [days, setDays] = useState('30')
  const to = isoDay(Date.now())
  const from = isoDay(Date.now() - (Number(days) - 1) * 86_400_000)
  return { days, setDays, from, to, query: `from=${from}&to=${to}` }
}

export function PlatformNumbers() {
  const { days, setDays, from, to, query } = usePeriod()
  const organizations = useGet<OrganizationStatistics>('/platform/organizations/statistics')
  const people = useGet<UserStatistics>('/platform/users/statistics')
  const backlog = useGet<EventBacklog>('/platform/events/backlog', { every: 30_000 })
  const numbers = useGet<PlatformAnalytics>(`/platform/analytics?${query}`, { keep: true })
  return (
    <>
      <PageTitle title="Attendaly in numbers" hint="Totals only. What happens inside an organization stays there." />
      {!!backlog.data?.failed && (
        <Link href="/platform/delivery" className="flex items-center justify-between gap-4 rounded-2xl bg-honey-100 px-5 py-4 text-sm font-medium text-honey-800 dark:bg-honey-400/15 dark:text-honey-200">
          <span>{count(backlog.data.failed, 'email or update', 'emails or updates')} could not be delivered.</span><span className="shrink-0 underline">Take a look</span>
        </Link>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Loaded query={organizations}>{(o) => <Tile href="/platform/organizations" label="Active organizations" value={o.active} lines={[`${o.createdRecently.toLocaleString()} new in 30 days`, `${o.suspended.toLocaleString()} suspended`]} />}</Loaded>
        <Loaded query={people}>{(p) => <Tile href="/platform/users" label="Active accounts" value={p.active} lines={[`${p.joinedRecently.toLocaleString()} new in 30 days`, `${p.unverified.toLocaleString()} not verified`, `${p.suspended.toLocaleString()} suspended`]} />}</Loaded>
      </div>
      <Tabs value={days} options={RANGES} onChange={setDays} />
      <Loaded query={numbers}>{(n) => (
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold">Check-ins each day</h2>
          <p className="mt-0.5 mb-4 text-[13px] text-zinc-500 dark:text-zinc-400">Members, visitors and events, in {count(n.activeOrganizations, 'organization')}.</p>
          <DailyChart days={everyDay(from, to, n.days.map((d) => ({ day: d.day, total: d.checkIns })))} unit="Check-ins" />
          <Usage of={n.summary} />
        </Card>
      )}</Loaded>
    </>
  )
}

function Tile({ href, label, value, lines }: { href: string; label: string; value: number; lines: string[] }) {
  return (
    <Link href={href} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm shadow-zinc-900/[0.03] transition-colors hover:border-brand-400 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-2 font-display text-4xl font-semibold tracking-tight">{value.toLocaleString()}</p>
      <p className="mt-2 flex flex-wrap gap-x-4 text-[13px] text-zinc-500 dark:text-zinc-400">{lines.map((line) => <span key={line}>{line}</span>)}</p>
    </Link>
  )
}

function Usage({ of: n }: { of: Analytics }) {
  const lines: [string, number][] = [['Members checked in', n.attendanceCheckIns], ['Visitors and children', n.guestCheckIns], ['Event check-ins', n.eventCheckIns], ['People served in queues', n.queueServed]]
  return <dl className="mt-5 grid gap-x-8 gap-y-2 border-t border-zinc-100 pt-4 text-[13px] sm:grid-cols-2 dark:border-zinc-800">{lines.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-zinc-500 dark:text-zinc-400">{k}</dt><dd className="font-medium tabular-nums">{v.toLocaleString()}</dd></div>)}</dl>
}

/** What is typed, once the typing pauses. */
function useSettled(value: string) {
  const [settled, setSettled] = useState(value)
  useEffect(() => { const timer = setTimeout(() => setSettled(value), 300); return () => clearTimeout(timer) }, [value])
  return settled
}

function SearchList<T>({ path, label, statuses, empty, children }: { path: string; label: string; statuses: [string, string][]; empty: ReactNode; children: (item: T) => ReactNode }) {
  const [text, setText] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const search = useSettled(text.trim())
  useEffect(() => setPage(0), [search, status])
  const list = useGet<Page<T>>(`${path}?size=25&page=${page}${search && `&search=${encodeURIComponent(search)}`}${status && `&status=${status}`}`, { keep: true })
  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-80"><Input label={label} type="search" maxLength={100} value={text} onChange={(e) => setText(e.target.value)} /></div>
        <Tabs value={status} options={[['', 'All'], ...statuses]} onChange={setStatus} />
      </div>
      <Card><Loaded query={list}>{({ items, hasNext }) => items.length || page ? <><Rows>{items.map(children)}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></>
        : search || status ? <Empty icon={Search} title="No matches">Try fewer letters or another filter.</Empty> : empty}</Loaded></Card>
    </>
  )
}

export function PlatformOrganizations() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <>
      <PageTitle title="Organizations" hint="Who uses Attendaly, and how much." />
      <SearchList<PlatformOrganization> path="/platform/organizations" label="Find by name" statuses={[['ACTIVE', 'Active'], ['SUSPENDED', 'Suspended']]} empty={<Empty icon={Building2} title="No organizations yet" />}>{(o) => (
        <li key={o.id}>
          <button type="button" onClick={() => setOpen(o.id)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{o.name}</span><span className="block truncate text-[13px] text-zinc-500">{words(o.type)}, {count(o.members, 'member')}, since {date(o.createdAt)}</span></span>
            {o.status === 'SUSPENDED' && <Status value={o.status} />}
          </button>
        </li>
      )}</SearchList>
      {open && <OrganizationDialog id={open} onClose={() => setOpen(null)} />}
    </>
  )
}

function OrganizationDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const details = useGet<PlatformOrganizationDetails>(`/platform/organizations/${id}`)
  const usage = useGet<Analytics>(`/platform/analytics/organizations/${id}`)
  const [asking, setAsking] = useState(false)
  const { send, busy } = useSend()
  if (!details.data) return <Dialog title="Organization" onClose={onClose}>{details.error ? <Failure error={details.error} retry={() => void details.refetch()} /> : <Loading />}</Dialog>
  const { organization: o, owners } = details.data
  const suspended = o.status === 'SUSPENDED'
  if (asking) {
    return (
      <Confirm title={`Suspend ${o.name}?`} action="Suspend" busy={busy} onClose={() => setAsking(false)} onConfirm={async () => { if ((await send('POST', `/platform/organizations/${id}/suspend`)).ok) onClose() }}>
        {count(o.members, 'member')} and all visitors are shut out at once. Nothing is deleted, and you can undo this. Its owners get an email.
      </Confirm>
    )
  }
  return (
    <Dialog title={o.name} hint={`${words(o.type)}, ${count(o.members, 'member')}, since ${date(o.createdAt)}`} onClose={onClose}>
      {suspended && <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:bg-rose-500/15 dark:text-rose-200">Suspended. Nobody can use it until you reactivate it.</p>}
      <h3 className="text-sm font-semibold">{owners.length === 1 ? 'Owner' : 'Owners'}</h3>
      <ul className="mt-2 space-y-2">{owners.map((p) => <li key={p.id} className="flex items-center gap-3 text-sm"><Avatar name={fullName(p)} src={p.pictureUrl} /><span className="min-w-0"><span className="block truncate font-medium">{fullName(p)}</span><a href={`mailto:${p.email}`} className="block truncate text-[13px] text-brand-700 hover:underline dark:text-brand-300">{p.email}</a></span></li>)}</ul>
      <h3 className="mt-6 text-sm font-semibold">Last 30 days</h3>
      <Loaded query={usage}>{(n) => <div className="-mt-2"><Usage of={n} /></div>}</Loaded>
      <div className="mt-6 flex justify-end">
        {suspended ? <Button busy={busy} onClick={async () => { if ((await send('POST', `/platform/organizations/${id}/reactivate`)).ok) onClose() }}>Reactivate</Button>
          : <Button look="danger" onClick={() => setAsking(true)}>Suspend</Button>}
      </div>
    </Dialog>
  )
}

function UserBadge({ of: p }: { of: PlatformUser }) {
  if (p.platformOperator) return <Badge tone="brand">Platform super admin</Badge>
  if (p.status === 'SUSPENDED') return <Status value={p.status} />
  if (p.status === 'DEACTIVATED') return <Badge>Closed</Badge>
  return p.emailVerified ? null : <Badge tone="warm">Not verified</Badge>
}

export function PlatformUsers() {
  const [suspending, setSuspending] = useState<PlatformUser | null>(null)
  const { send, busy } = useSend()
  return (
    <>
      <PageTitle title="People" hint="Everyone with an Attendaly account." />
      <SearchList<PlatformUser> path="/platform/users" label="Find by name or email" statuses={[['ACTIVE', 'Active'], ['SUSPENDED', 'Suspended'], ['DEACTIVATED', 'Closed']]} empty={<Empty icon={Users} title="No accounts yet" />}>{(p) => (
        <li key={p.id} className="flex items-center gap-3 px-5 py-3.5">
          <Avatar name={fullName(p)} src={p.pictureUrl} />
          <div className="min-w-0 flex-1"><p className="flex items-center gap-2 text-sm font-medium"><span className="truncate">{fullName(p)}</span><UserBadge of={p} /></p><p className="truncate text-[13px] text-zinc-500">{p.email}, since {date(p.createdAt)}</p></div>
          {p.status === 'SUSPENDED' ? <Button look="outline" size="sm" disabled={busy} onClick={() => void send('POST', `/platform/users/${p.id}/reactivate`)}>Reactivate</Button>
            : p.status === 'ACTIVE' && !p.platformOperator && <Button look="ghost" size="sm" onClick={() => setSuspending(p)}>Suspend</Button>}
        </li>
      )}</SearchList>
      {suspending && <Confirm title={`Suspend ${fullName(suspending)}?`} action="Suspend" busy={busy} onClose={() => setSuspending(null)} onConfirm={async () => { if ((await send('POST', `/platform/users/${suspending.id}/suspend`)).ok) setSuspending(null) }}>They are signed out and cannot sign in again until you reactivate them. Nothing is deleted. They get an email.</Confirm>}
    </>
  )
}

export function PlatformDelivery() {
  const [page, setPage] = useState(0)
  const backlog = useGet<EventBacklog>('/platform/events/backlog', { every: 10_000 })
  const failed = useGet<Page<FailedEvent>>(`/platform/events/failed?size=25&page=${page}`, { every: 10_000 })
  const { send, busy } = useSend()
  return (
    <>
      <PageTitle title="Delivery" hint="Emails and updates that did not get through after several tries.">
        {!!backlog.data?.failed && <Button busy={busy} onClick={async () => { if ((await send('POST', '/platform/events/failed/retry')).ok) setPage(0) }}><RotateCw className="size-4" />Try all again</Button>}
      </PageTitle>
      <Card>
        <Loaded query={failed}>{({ items, hasNext }) => items.length || page ? <><CardTitle title={count(backlog.data?.failed ?? items.length, 'failure')} /><Rows>{items.map((e) => (
          <li key={e.id} className="px-5 py-3.5"><div className="flex flex-wrap items-baseline justify-between gap-x-4"><p className="text-sm font-medium">{words(e.eventType)}</p><time dateTime={e.occurredAt} className="text-[13px] text-zinc-500">{dateTime(e.occurredAt)}</time></div>
            {e.lastError && <p className="mt-1 text-[13px] break-words text-zinc-500 dark:text-zinc-400">{e.lastError}</p>}</li>
        ))}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></> : <Empty icon={CircleCheck} title="Everything got through">{backlog.data?.waiting ? `${count(backlog.data.waiting, 'update')} on the way.` : 'Failures show up here.'}</Empty>}</Loaded>
      </Card>
    </>
  )
}
