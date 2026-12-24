'use client'

import { CalendarClock, Pencil, Plus, Square } from 'lucide-react'
import { useState } from 'react'
import { Combobox } from '@/components/combobox'
import { PlacePicker, RulePicker } from '@/components/pickers'
import { useGet, useSend } from '@/components/session'
import { Badge, Button, Card, Confirm, Dialog, DialogActions, Empty, fields, IconButton, Input, Loaded, PageTitle, Pager, Rows, Select } from '@/components/ui'
import type { Page } from '@/lib/api'
import { clock, words } from '@/lib/format'
import type { WeeklySchedule } from '@/lib/types'
import { GuestOptions } from './sessions'

const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']

export function Weekly() {
  const [page, setPage] = useState(0)
  const schedules = useGet<Page<WeeklySchedule>>(`/attendance/weekly-schedules?size=50&page=${page}`)
  const [editing, setEditing] = useState<WeeklySchedule | 'new' | null>(null)
  const [stopping, setStopping] = useState<WeeklySchedule | null>(null)
  const { send, busy } = useSend()
  return (
    <>
      <PageTitle title="Weekly sessions" hint="Set it once. It opens and closes by itself every week."><Button onClick={() => setEditing('new')}><Plus className="size-4" />New weekly session</Button></PageTitle>
      <Card>
        <Loaded query={schedules}>{({ items, hasNext }) => items.length || page ? <><Rows>{items.map((w) => (
          <li key={w.id} className="flex items-center gap-4 px-5 py-4">
            <CalendarClock className="size-5 shrink-0 text-brand-600 dark:text-brand-300" />
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{w.name}</p><p className="text-[13px] text-zinc-500 dark:text-zinc-400">{words(w.dayOfWeek)}s at {clock(w.startTime)} for {w.durationMinutes} minutes ({w.timeZone.replaceAll('_', ' ')})</p></div>
            <span className="hidden gap-1.5 sm:flex">{w.guestCheckIn && <Badge>Visitors</Badge>}{w.childPickup && <Badge>Child pickup</Badge>}</span>
            <IconButton label={`Edit ${w.name}`} icon={Pencil} onClick={() => setEditing(w)} /><IconButton label={`Stop ${w.name}`} icon={Square} onClick={() => setStopping(w)} />
          </li>
        ))}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></> : <Empty icon={CalendarClock} title="Nothing repeats yet" action={<Button onClick={() => setEditing('new')}>Add a weekly session</Button>}>Great for services, classes and meetings.</Empty>}</Loaded>
      </Card>
      {editing && <Editor schedule={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
      {stopping && <Confirm title={`Stop ${stopping.name}?`} action="Stop repeating" busy={busy} onClose={() => setStopping(null)} onConfirm={async () => { if ((await send('DELETE', `/attendance/weekly-schedules/${stopping.id}`)).ok) setStopping(null) }}>
        Upcoming sessions that have not opened are cancelled. Past attendance stays. To skip one week only, cancel that week's session instead.</Confirm>}
    </>
  )
}

function Editor({ schedule: w, onClose }: { schedule?: WeeklySchedule; onClose: () => void }) {
  const { send, busy } = useSend()
  const [rule, setRule] = useState(w?.presencePolicyId ?? '')
  const zone = w?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  const zones = [...new Set([zone, ...Intl.supportedValuesOf('timeZone')])]
  return (
    <Dialog title={w ? 'Edit weekly session' : 'New weekly session'} hint={w ? 'Changes apply to sessions that have not opened yet.' : undefined} onClose={onClose}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault()
        const f = fields(e.currentTarget)
        const body = { ...f, durationMinutes: Number(f.durationMinutes), lateAfterMinutes: f.lateAfterMinutes ? Number(f.lateAfterMinutes) : undefined, opensMinutesBefore: Number(f.opensMinutesBefore ?? 0), guestCheckIn: !!f.guestCheckIn, childPickup: !!f.childPickup }
        const r = w ? await send('PUT', `/attendance/weekly-schedules/${w.id}`, body) : await send('POST', '/attendance/weekly-schedules', body)
        if (r.ok) onClose()
      }}>
        <Input label="Name" name="name" required maxLength={200} defaultValue={w?.name} autoFocus />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Day" name="dayOfWeek" defaultValue={w?.dayOfWeek ?? 'SUNDAY'}>{DAYS.map((d) => <option key={d} value={d}>{words(d)}</option>)}</Select>
          <Input label="Starts" name="startTime" type="time" required defaultValue={w?.startTime.slice(0, 5) ?? '09:00'} />
          <Input label="Lasts (minutes)" name="durationMinutes" type="number" required min={5} max={1440} defaultValue={w?.durationMinutes ?? 120} />
          <Input label="Check-in opens (minutes before)" name="opensMinutesBefore" type="number" min={0} max={1440} defaultValue={w?.opensMinutesBefore ?? 30} />
          <Input label="Late after (minutes)" name="lateAfterMinutes" type="number" min={0} max={1440} defaultValue={w?.lateAfterMinutes} hint="Empty: nobody is late." />
          <Combobox label="Time zone" name="timeZone" required defaultValue={zone} options={zones.map((z) => ({ value: z, label: z.replaceAll('_', ' ') }))} />
        </div>
        <RulePicker value={rule} onChange={(e) => setRule(e.target.value)} />
        <PlacePicker defaultValue={w?.locationId} />
        <GuestOptions rule={!!rule} guests={w?.guestCheckIn ?? false} pickup={w?.childPickup ?? false} />
        <DialogActions onClose={onClose} busy={busy}>Save</DialogActions>
      </form>
    </Dialog>
  )
}
