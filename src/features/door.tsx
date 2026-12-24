'use client'

import { Baby, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { useAll, useGet, useOrganization, useSend } from '@/components/session'
import { Badge, Button, Card, Check, Code, Confirm, Dialog, DialogActions, Empty, fields, IconButton, Input, Loaded, Rows, Tabs } from '@/components/ui'
import { fullName, time } from '@/lib/format'
import type { AddedGuests, AttendanceSession, ConsentNotice, Guest, Membership, WithUser } from '@/lib/types'

export const PHONE = { type: 'tel', autoComplete: 'tel', maxLength: 20, pattern: '\\s*\\+?[0-9][0-9 \\(\\)\\-]{5,18}\\s*', title: 'Digits, spaces and an optional +' } as const

/** A growing list of names, for the children someone brought. */
export function ChildNames({ names, onChange, required }: { names: string[]; onChange: (names: string[]) => void; required?: boolean }) {
  return (
    <fieldset className="space-y-2.5">
      {names.map((name, i) => (
        <div key={i} className="flex items-end gap-1">
          <div className="flex-1"><Input label={`Child ${i + 1}`} value={name} required maxLength={100} autoComplete="off" onChange={(e) => onChange(names.map((n, j) => (j === i ? e.target.value : n)))} /></div>
          {(!required || names.length > 1) && <IconButton label={`Remove child ${i + 1}`} icon={X} onClick={() => onChange(names.filter((_, j) => j !== i))} />}
        </div>
      ))}
      {names.length < 10 && <Button look="outline" size="sm" onClick={() => onChange([...names, ''])}><Plus className="size-4" />{names.length ? 'Add another child' : 'Add a child'}</Button>}
    </fieldset>
  )
}

export function PickupCode({ code }: { code: string }) {
  return (
    <div className="rounded-2xl bg-brand-50 p-5 text-center dark:bg-brand-500/10">
      <p className="mb-3 text-sm font-medium">Pickup code</p><Code large>{code}</Code>
      <p className="mt-3 text-[13px] text-zinc-600 dark:text-zinc-300">Whoever collects the children must say this code. Keep it to yourself.</p>
    </div>
  )
}

export function AddGuest({ session, onClose }: { session: AttendanceSession; onClose: () => void }) {
  const notice = useGet<ConsentNotice>('/attendance/consent-notice')
  const { send, busy } = useSend()
  const [kind, setKind] = useState<'VISITOR' | 'CHILD'>('VISITOR')
  const [children, setChildren] = useState<string[]>([])
  const [code, setCode] = useState<string>()
  if (code) return <Dialog title="Give them this code" onClose={onClose}><PickupCode code={code} /><p className="mt-4 text-sm text-zinc-500">It is not shown again.</p><Button className="mt-5 w-full" onClick={onClose}>Done</Button></Dialog>
  return (
    <Dialog title="Add someone" onClose={onClose}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault()
        const { name, phone, firstVisit } = fields(e.currentTarget)
        const visitor = kind === 'VISITOR'
        const r = await send<AddedGuests>('POST', `/attendance/sessions/${session.id}/guests`, { kind, name, phone, children: visitor ? children.map((c) => c.trim()) : undefined, firstVisit: visitor ? !!firstVisit : undefined, consent: true })
        if (r.ok) { if (r.data.pickupCode) setCode(r.data.pickupCode); else onClose() }
      }}>
        <Tabs value={kind} options={[['VISITOR', 'Visitor'], ['CHILD', 'Child on their own']]} onChange={setKind} />
        <Input label="Name" name="name" required maxLength={100} autoComplete="off" autoFocus />
        <Input label={kind === 'CHILD' ? 'Phone of a parent or guardian (optional)' : 'Phone (optional)'} name="phone" {...PHONE} autoComplete="off" />
        {kind === 'VISITOR' && <><ChildNames names={children} onChange={setChildren} /><Check name="firstVisit" label="This is their first visit" /></>}
        <Loaded query={notice}>{({ text }) => <div className="rounded-xl bg-zinc-50 p-4 text-[13px] leading-relaxed text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300"><p className="mb-1 font-semibold">Read this to them first</p>{text}</div>}</Loaded>
        <Check required label="They agreed" />
        <DialogActions onClose={onClose} busy={busy}>Check in</DialogActions>
      </form>
    </Dialog>
  )
}

/** Hands children back. The code finds a family without showing staff anyone's code. */
export function PickupDesk({ session }: { session: AttendanceSession }) {
  const { organization, can } = useOrganization()
  const seesPeople = can('MEMBER_VIEW')
  const people = useAll<WithUser<Membership>>(seesPeople ? `/organizations/${organization.id}/members` : null)
  const guests = useAll<Guest>(`/attendance/sessions/${session.id}/guests`)
  const { send, busy } = useSend()
  const [code, setCode] = useState('')
  const [found, setFound] = useState<string[] | null>(null)
  const [override, setOverride] = useState<Guest | null>(null)
  const children = guests.data?.filter((g) => g.usesPickupCode) ?? []
  const waiting = children.filter((g) => !g.pickedUpAt)
  const family = children.filter((g) => found?.includes(g.id))
  /** Who brought the child. Two children can share a name. Ushers do not see the member list, so for members it stays general. */
  const broughtBy = (child: Guest) => {
    const visitor = guests.data?.find((g) => g.id === child.guardianGuestId)?.name
    const member = people.data?.find((p) => p.details.userId === child.guardianUserId)
    return visitor ?? (member ? fullName(member.user) : child.guardianUserId ? 'a member' : 'our team')
  }
  const reset = () => { setCode(''); setFound(null) }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Collect children</h2><p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Ask for the family's pickup code.</p>
        <form className="mt-5 space-y-4" onSubmit={async (e) => { e.preventDefault(); const r = await send<{ guestIds: string[] }>('POST', `/attendance/sessions/${session.id}/pickups/find`, { code }, { quiet: true }); setFound(r.ok ? r.data.guestIds : null) }}>
          <Input label="Pickup code" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setFound(null) }} required maxLength={20} autoComplete="off" autoCapitalize="characters" className="text-center font-display text-2xl tracking-[0.25em] sm:text-2xl" />
          <Button type="submit" size="lg" busy={busy && !found} className="w-full">Find the children</Button>
        </form>
        {found && <div className="mt-5 rounded-2xl border border-brand-300 dark:border-brand-500/40"><Rows>{family.map((g) => (
          <li key={g.id} className="flex items-center gap-3 p-4"><Baby className="size-5 text-brand-600" /><p className="flex-1 font-medium">{g.name}</p>
            {g.pickedUpAt ? <Badge>Left {time(g.pickedUpAt)}</Badge> : <Button size="sm" disabled={busy} onClick={() => void send('POST', `/attendance/guests/${g.id}/pick-up`, { code })}>Hand over</Button>}</li>
        ))}</Rows><div className="border-t border-zinc-100 p-3 text-center dark:border-zinc-800"><Button look="ghost" size="sm" onClick={reset}>Next family</Button></div></div>}
      </Card>
      <Card>
        <h2 className="px-5 pt-5 text-[15px] font-semibold">Still waiting{guests.data && ` (${waiting.length})`}</h2>
        <Loaded query={guests}>{() => waiting.length ? <div className="mt-3"><Rows>{waiting.map((g) => (
          <li key={g.id} className="flex items-center gap-3 px-5 py-3"><Baby className="size-4 text-zinc-400" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{g.name}</p><p className="truncate text-[13px] text-zinc-500">Checked in by {broughtBy(g)}, {time(g.checkedInAt)}</p></div>{can('ATTENDANCE_MANAGE') && <Button look="ghost" size="sm" onClick={() => setOverride(g)}>No code</Button>}</li>
        ))}</Rows></div> : <Empty icon={Baby} title="No children waiting" />}</Loaded>
      </Card>
      {override && <Confirm title={`Hand over ${override.name} without a code?`} action="Hand over" busy={busy} onClose={() => setOverride(null)} onConfirm={async () => { if ((await send('POST', `/attendance/guests/${override.id}/pick-up`, { withoutCode: true })).ok) setOverride(null) }}>
        Checked in by {broughtBy(override)}. Only do this when you know the person collecting. The activity log records that no code was given, and that it was you.</Confirm>}
    </div>
  )
}
