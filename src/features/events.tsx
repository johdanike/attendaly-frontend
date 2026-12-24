'use client'

import { CalendarDays, ChevronRight, FileText, MonitorUp, Plus } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useState } from 'react'
import { PlacePicker, RulePicker } from '@/components/pickers'
import { useAll, useGet, useOrganization, useSend } from '@/components/session'
import { Avatar, Button, ButtonLink, Card, CardTitle, Confirm, Dialog, DialogActions, Empty, fields, Input, Loaded, PageTitle, Pager, Rows, Status, Textarea } from '@/components/ui'
import type { Page } from '@/lib/api'
import { checkInPath } from '@/lib/check-in'
import { dateTime, fromInput, fullName, time, toInput } from '@/lib/format'
import type { Event, EventCheckIn, Location, WithUser } from '@/lib/types'

export function Events() {
  const { can } = useOrganization()
  const manages = can('EVENT_MANAGE')
  const [page, setPage] = useState(0)
  const [creating, setCreating] = useState(false)
  const events = useGet<Page<Event>>(`/events?size=20&page=${page}`)
  const { send, busy } = useSend()
  const start = new Date(Math.ceil(Date.now() / 3_600_000) * 3_600_000)
  return (
    <>
      <PageTitle title="Events" hint="One-off occasions people check in to.">{manages && <Button onClick={() => setCreating(true)}><Plus className="size-4" />New event</Button>}</PageTitle>
      <Card>
        <Loaded query={events}>{({ items, hasNext }) => items.length || page ? <><Rows>{items.map((e) => (
          <li key={e.id}><Link href={`/app/events/${e.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
            <CalendarDays className="size-5 shrink-0 text-brand-600 dark:text-brand-300" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{e.name}</span><span className="text-[13px] text-zinc-500">{dateTime(e.startsAt)}</span></span><Status value={e.status} /><ChevronRight className="size-4 text-zinc-400" />
          </Link></li>
        ))}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></> : <Empty icon={CalendarDays} title="No events yet" action={manages && <Button onClick={() => setCreating(true)}>Create an event</Button>} />}</Loaded>
      </Card>
      {creating && <Dialog title="New event" hint="Only managers see it until you publish it." onClose={() => setCreating(false)}>
        <form className="space-y-4" onSubmit={async (ev) => { ev.preventDefault(); const f = fields(ev.currentTarget); if ((await send('POST', '/events', { ...f, startsAt: fromInput(f.startsAt!), endsAt: fromInput(f.endsAt!) })).ok) setCreating(false) }}>
          <Input label="Name" name="name" required maxLength={200} autoFocus /><Textarea label="Description (optional)" name="description" maxLength={2000} />
          <div className="grid gap-4 sm:grid-cols-2"><Input label="Starts" name="startsAt" type="datetime-local" required defaultValue={toInput(start)} /><Input label="Ends" name="endsAt" type="datetime-local" required defaultValue={toInput(new Date(start.getTime() + 10_800_000))} /></div>
          <RulePicker /><PlacePicker /><DialogActions onClose={() => setCreating(false)} busy={busy}>Create event</DialogActions>
        </form></Dialog>}
    </>
  )
}

const STEPS: Partial<Record<Event['status'], [string, string]>> = { DRAFT: ['publish', 'Publish'], PUBLISHED: ['open', 'Open check-in'], OPEN: ['close', 'Close check-in'], CLOSED: ['open', 'Open again'] }

export function EventDetail() {
  const { id } = useParams<{ id: string }>()
  const { organization, showsCodes, takesPart, can } = useOrganization()
  const manages = can('EVENT_MANAGE')
  const event = useGet<Event>(`/events/${id}`, { every: 15_000 })
  const places = useAll<Location>('/locations')
  const { send, busy } = useSend()
  const [asking, setAsking] = useState<'cancel' | 'complete' | null>(null)
  const move = async (step: string) => { if ((await send('POST', `/events/${id}/${step}`)).ok) setAsking(null) }
  return (
    <Loaded query={event}>{(e) => {
      const step = STEPS[e.status]
      const place = places.data?.find((p) => p.id === e.locationId)
      return (
        <>
          <PageTitle back={{ href: '/app/events', label: 'Events' }} title={e.name} hint={`${dateTime(e.startsAt)} to ${dateTime(e.endsAt)}${place ? ` at ${place.name}` : ''}`}><Status value={e.status} /></PageTitle>
          <div className="flex flex-wrap gap-2">
            {takesPart && e.status === 'OPEN' && <ButtonLink href={checkInPath('event', id, organization.id)}>Check in</ButtonLink>}
            {showsCodes && e.status === 'OPEN' && e.presencePolicyId && <ButtonLink look={takesPart ? 'outline' : 'primary'} href={`/display/event/${id}`}><MonitorUp className="size-4" />Show the code</ButtonLink>}
            {manages && step && <Button look={e.status === 'OPEN' || e.status === 'CLOSED' ? 'outline' : 'primary'} disabled={busy} onClick={() => void move(step[0])}>{step[1]}</Button>}
            {manages && e.status === 'CLOSED' && <Button look="outline" onClick={() => setAsking('complete')}>Mark as finished</Button>}
            {manages && ['DRAFT', 'PUBLISHED', 'OPEN'].includes(e.status) && <Button look="ghost" onClick={() => setAsking('cancel')}>Cancel event</Button>}
            {can('REPORT_VIEW') && e.status !== 'DRAFT' && <ButtonLink look="ghost" href={`/app/reports?occasion=${id}`}><FileText className="size-4" />Report</ButtonLink>}
          </div>
          {e.description && <Card className="p-5 text-sm leading-relaxed whitespace-pre-line">{e.description}</Card>}
          {manages && e.status !== 'DRAFT' && <CheckIns id={id} open={e.status === 'OPEN'} />}
          {asking && <Confirm title={asking === 'cancel' ? 'Cancel this event?' : 'Mark as finished?'} action={asking === 'cancel' ? 'Cancel event' : 'Mark as finished'} busy={busy} onClose={() => setAsking(null)} onConfirm={() => void move(asking)}>It cannot be opened again afterwards.</Confirm>}
        </>
      )
    }}</Loaded>
  )
}

function CheckIns({ id, open }: { id: string; open: boolean }) {
  const [page, setPage] = useState(0)
  const list = useGet<Page<WithUser<EventCheckIn>>>(`/events/${id}/check-ins?size=50&page=${page}`, { every: open ? 5_000 : undefined })
  return (
    <Card>
      <CardTitle title="Checked in" />
      <Loaded query={list}>{({ items, hasNext }) => items.length || page ? <div className="mt-3"><Rows>{items.map(({ user, details }) => <li key={details.id} className="flex items-center gap-3 px-5 py-3"><Avatar name={fullName(user)} src={user?.pictureUrl} /><p className="min-w-0 flex-1 truncate text-sm font-medium">{fullName(user)}</p><span className="text-[13px] text-zinc-500">{time(details.checkedInAt)}</span></li>)}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></div> : <Empty icon={CalendarDays} title="Nobody has checked in yet" />}</Loaded>
    </Card>
  )
}
