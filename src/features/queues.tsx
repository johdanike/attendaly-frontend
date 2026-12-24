'use client'

import { ChevronRight, FileText, MonitorUp, Plus, Ticket } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useState } from 'react'
import { Rings } from '@/components/brand'
import { PlacePicker, RulePicker } from '@/components/pickers'
import { useAll, useGet, useOrganization, useSend } from '@/components/session'
import { Avatar, Button, ButtonLink, Card, CardTitle, Confirm, Dialog, DialogActions, Empty, fields, Input, Loaded, PageTitle, Pager, Rows, Status } from '@/components/ui'
import type { Page } from '@/lib/api'
import { checkInPath } from '@/lib/check-in'
import { fullName, minutes, time } from '@/lib/format'
import type { Location, Queue, QueueEntry, QueueStatus, WithUser } from '@/lib/types'

export function Queues() {
  const { can } = useOrganization()
  const manages = can('QUEUE_MANAGE')
  const [page, setPage] = useState(0)
  const [creating, setCreating] = useState(false)
  const queues = useGet<Page<Queue>>(`/queues?size=30&page=${page}`)
  const { send, busy } = useSend()
  return (
    <>
      <PageTitle title="Queues" hint="Take a number and wait anywhere.">{manages && <Button onClick={() => setCreating(true)}><Plus className="size-4" />New queue</Button>}</PageTitle>
      <Card>
        <Loaded query={queues}>{({ items, hasNext }) => items.length || page ? <><Rows>{items.map((q) => (
          <li key={q.id}><Link href={`/app/queues/${q.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
            <Ticket className="size-5 shrink-0 text-brand-600 dark:text-brand-300" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{q.name}</span><span className="text-[13px] text-zinc-500">Room for {q.capacity.toLocaleString()}</span></span><Status value={q.status} /><ChevronRight className="size-4 text-zinc-400" />
          </Link></li>
        ))}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></> : <Empty icon={Ticket} title="No queues yet" action={manages && <Button onClick={() => setCreating(true)}>Create a queue</Button>} />}</Loaded>
      </Card>
      {creating && <Dialog title="New queue" onClose={() => setCreating(false)}>
        <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const f = fields(e.currentTarget); if ((await send('POST', '/queues', { ...f, capacity: Number(f.capacity) })).ok) setCreating(false) }}>
          <Input label="Name" name="name" required maxLength={200} autoFocus /><Input label="How many people fit at once" name="capacity" type="number" min={1} max={100000} required defaultValue={50} />
          <RulePicker label="To join, people must" /><PlacePicker /><DialogActions onClose={() => setCreating(false)} busy={busy}>Create queue</DialogActions>
        </form></Dialog>}
    </>
  )
}

const atPlace = (name?: string) => (name ? `At ${name}. ` : '')

export function QueueDetail() {
  const { id } = useParams<{ id: string }>()
  const { organization, showsCodes, takesPart, can } = useOrganization()
  const manages = can('QUEUE_MANAGE')
  const queue = useGet<Queue>(`/queues/${id}`)
  const places = useAll<Location>('/locations')
  const status = useGet<QueueStatus>(`/queues/${id}/status`, { every: 4_000 })
  const { send, busy } = useSend()
  const [leaving, setLeaving] = useState(false)
  return (
    <Loaded query={queue}>{(q) => <Loaded query={status}>{(s) => (
      <>
        <PageTitle back={{ href: '/app/queues', label: 'Queues' }} title={q.name} hint={`${atPlace(places.data?.find((p) => p.id === q.locationId)?.name)}${s.waiting} waiting. ${s.nowServing.length ? `Now serving ${s.nowServing.map((n) => `#${n}`).join(', ')}.` : 'Nobody is being served.'}`}><Status value={s.status} /></PageTitle>
        <div className="flex flex-wrap gap-2">
          {manages && <Button disabled={busy || s.waiting === 0} onClick={() => void send('POST', `/queues/${id}/call-next`)}>Call the next person</Button>}
          {showsCodes && s.status === 'OPEN' && q.presencePolicyId && <ButtonLink look="outline" href={`/display/queue/${id}`}><MonitorUp className="size-4" />Show the code</ButtonLink>}
          {manages && <Button look="outline" disabled={busy} onClick={() => void send('POST', `/queues/${id}/${s.status === 'OPEN' ? 'close' : 'open'}`)}>{s.status === 'OPEN' ? 'Stop new people joining' : 'Open the queue'}</Button>}
          {can('REPORT_VIEW') && <ButtonLink look="ghost" href={`/app/reports?occasion=${id}`}><FileText className="size-4" />Report</ButtonLink>}
        </div>
        {takesPart && (s.mine ? (
          <section className="relative overflow-hidden rounded-3xl bg-brand-800 p-6 text-white sm:p-8">
            <Rings className="-top-44 -right-52 size-[34rem]" />
            <div className="relative flex flex-wrap items-end justify-between gap-6">
              <div><p className="text-sm font-medium text-signal">{s.mine.status === 'CALLED' ? 'It is your turn. Please come forward.' : s.mine.status === 'SERVING' ? 'You are being served.' : 'Your number'}</p>
                <p className="mt-1 font-display text-7xl font-bold tracking-tight">#{s.mine.queueNumber}</p>
                {s.mine.status === 'WAITING' && <p className="mt-3 text-sm text-white/75">{s.mine.position <= 1 ? 'You are next.' : `${s.mine.position - 1} ahead of you.`}{s.mine.estimatedWaitSeconds !== undefined && ` About ${minutes(s.mine.estimatedWaitSeconds)}.`}</p>}</div>
              {s.mine.status !== 'SERVING' && <Button look="glass" onClick={() => setLeaving(true)}>Leave the queue</Button>}
            </div>
          </section>
        ) : <Card className="flex flex-wrap items-center justify-between gap-4 p-5"><p className="text-sm">{s.status === 'OPEN' ? 'You are not in this queue.' : 'This queue is closed for now.'}</p>{s.status === 'OPEN' && <ButtonLink href={checkInPath('queue', id, organization.id)}>Join the queue</ButtonLink>}</Card>)}
        {manages && <Entries id={id} />}
        {leaving && <Confirm title="Leave the queue?" action="Leave" busy={busy} onClose={() => setLeaving(false)} onConfirm={async () => { if ((await send('DELETE', `/queues/${id}/leave`)).ok) setLeaving(false) }}>You lose your place. Joining again puts you at the end.</Confirm>}
      </>
    )}</Loaded>}</Loaded>
  )
}

function Entries({ id }: { id: string }) {
  const [page, setPage] = useState(0)
  const entries = useGet<Page<WithUser<QueueEntry>>>(`/queues/${id}/entries?size=50&page=${page}`, { every: 4_000 })
  const { send, busy } = useSend()
  const move = (entry: QueueEntry, step: string) => void send('POST', `/queues/${id}/entries/${entry.id}/${step}`)
  return (
    <Card>
      <CardTitle title="In the queue" />
      <Loaded query={entries}>{({ items, hasNext }) => items.length || page ? <div className="mt-3"><Rows>{items.map(({ user, details: e }) => (
        <li key={e.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
          <span className="w-12 font-display text-lg font-semibold">#{e.queueNumber}</span><Avatar name={fullName(user)} src={user?.pictureUrl} />
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{fullName(user)}</p><p className="text-[13px] text-zinc-500">Joined {time(e.joinedAt)}</p></div><Status value={e.status} />
          {e.status === 'CALLED' && <><Button size="sm" disabled={busy} onClick={() => move(e, 'serve')}>They are here</Button><Button look="outline" size="sm" disabled={busy} onClick={() => move(e, 'skip')}>Skip</Button></>}
          {e.status === 'SERVING' && <Button size="sm" disabled={busy} onClick={() => move(e, 'complete')}>Done</Button>}
        </li>
      ))}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></div> : <Empty icon={Ticket} title="The queue is empty" />}</Loaded>
    </Card>
  )
}
