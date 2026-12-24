'use client'

import { KeyRound, Mail, UserMinus, UserPlus, Users } from 'lucide-react'
import { useState } from 'react'
import { useGet, useOrganization, useSend, useSession } from '@/components/session'
import { Avatar, Button, Card, CardTitle, Code, Confirm, Dialog, DialogActions, Empty, fields, IconButton, Input, Loaded, PageTitle, Pager, Rows, Select, Status } from '@/components/ui'
import type { Page } from '@/lib/api'
import { date, fullName, words } from '@/lib/format'
import type { Membership, Role, SentInvitation, WithUser } from '@/lib/types'

const ROLES: [Role, string][] = [['MEMBER', 'Checks in, joins queues and events'], ['USHER', 'A member who also shows codes, adds visitors and hands over children'], ['ADMIN', 'Runs everything, except owners'], ['OWNER', 'Runs everything']]

function RolePicker({ value }: { value?: Role }) {
  const { role } = useOrganization()
  return <Select label="Role" name="role" defaultValue={value ?? 'MEMBER'}>{ROLES.filter(([r]) => r !== 'OWNER' || role === 'OWNER').map(([r, hint]) => <option key={r} value={r}>{words(r)}: {hint}</option>)}</Select>
}

export function People() {
  const { user: me } = useSession()
  const { organization, role } = useOrganization()
  const base = `/organizations/${organization.id}`
  const [page, setPage] = useState(0)
  const members = useGet<Page<WithUser<Membership>>>(`${base}/members?size=50&page=${page}`)
  const [inviting, setInviting] = useState(false)
  const [code, setCode] = useState(false)
  const [changing, setChanging] = useState<WithUser<Membership> | null>(null)
  const [removing, setRemoving] = useState<WithUser<Membership> | null>(null)
  const { send, busy } = useSend()
  return (
    <>
      <PageTitle title="People" hint="Everyone who belongs here, and what each of them may do.">
        <Button look="outline" onClick={() => setCode(true)}><KeyRound className="size-4" />Join code</Button><Button onClick={() => setInviting(true)}><UserPlus className="size-4" />Invite</Button>
      </PageTitle>
      <Card>
        <Loaded query={members}>{({ items, hasNext }) => <><Rows>{items.map((m) => {
          const mayTouch = m.details.userId !== me.id && (m.details.role !== 'OWNER' || role === 'OWNER')
          return (
            <li key={m.details.id} className="flex items-center gap-3 px-5 py-3.5">
              <Avatar name={fullName(m.user)} />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{fullName(m.user)}{m.details.userId === me.id && ' (you)'}</p><p className="truncate text-[13px] text-zinc-500">{m.user?.email}</p></div>
              {mayTouch ? <Button look="outline" size="sm" onClick={() => setChanging(m)}>{words(m.details.role)}</Button> : <span className="px-3 text-[13px] text-zinc-500">{words(m.details.role)}</span>}
              {mayTouch && <IconButton label={`Remove ${fullName(m.user)}`} icon={UserMinus} onClick={() => setRemoving(m)} />}
            </li>
          )
        })}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></>}</Loaded>
      </Card>
      <Invitations base={base} />

      {inviting && <Dialog title="Invite someone" hint="They get an email and join only if they accept." onClose={() => setInviting(false)}>
        <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if ((await send('POST', `${base}/invitations`, fields(e.currentTarget))).ok) setInviting(false) }}>
          <Input label="Email" name="email" type="email" required maxLength={254} autoComplete="off" autoFocus /><RolePicker />
          <DialogActions onClose={() => setInviting(false)} busy={busy}>Send invitation</DialogActions>
        </form></Dialog>}
      {code && <JoinCode base={base} onClose={() => setCode(false)} />}
      {changing && <Dialog title={`Change ${fullName(changing.user)}'s role`} onClose={() => setChanging(null)}>
        <form onSubmit={async (e) => { e.preventDefault(); if ((await send('PUT', `${base}/members/${changing.details.userId}/role`, fields(e.currentTarget))).ok) setChanging(null) }}>
          <RolePicker value={changing.details.role} /><DialogActions onClose={() => setChanging(null)} busy={busy}>Save</DialogActions>
        </form></Dialog>}
      {removing && <Confirm title={`Remove ${fullName(removing.user)}?`} action="Remove" busy={busy} onClose={() => setRemoving(null)} onConfirm={async () => { if ((await send('DELETE', `${base}/members/${removing.details.userId}`)).ok) setRemoving(null) }}>They lose access at once and leave any queue. Their past attendance stays.</Confirm>}
    </>
  )
}

function Invitations({ base }: { base: string }) {
  const [page, setPage] = useState(0)
  const invitations = useGet<Page<SentInvitation>>(`${base}/invitations?size=20&page=${page}`)
  const { send, busy } = useSend()
  return (
    <Card>
      <CardTitle title="Invitations" />
      <Loaded query={invitations}>{({ items, hasNext }) => items.length || page ? <div className="mt-3"><Rows>{items.map((i) => (
        <li key={i.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
          <Mail className="size-4 text-zinc-400" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{i.email}</p><p className="text-[13px] text-zinc-500">{words(i.role)}, {i.status === 'PENDING' ? `open until ${date(i.expiresAt)}` : `sent ${date(i.createdAt)}`}</p></div>
          <Status value={i.status} />{i.status === 'PENDING' && <Button look="ghost" size="sm" disabled={busy} onClick={() => void send('DELETE', `${base}/invitations/${i.id}`)}>Withdraw</Button>}
        </li>
      ))}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></div> : <Empty icon={Users} title="No open invitations">Invite people by email, or share a join code.</Empty>}</Loaded>
    </Card>
  )
}

function JoinCode({ base, onClose }: { base: string; onClose: () => void }) {
  const { send, busy } = useSend()
  const [code, setCode] = useState<string>()
  return (
    <Dialog title="Join code" hint="Anyone with the code can join as a member. Making a new one stops the old one." onClose={onClose}>
      {code && <div className="mb-5 text-center"><Code large>{code}</Code><p className="mt-3 text-[13px] text-zinc-500">Copy it now. It is not shown again.</p></div>}
      <div className="grid gap-2 sm:grid-cols-2">
        <Button look="outline" disabled={busy} onClick={async () => { if ((await send('DELETE', `${base}/join-code`)).ok) setCode(undefined) }}>Turn off the code</Button>
        <Button disabled={busy} onClick={async () => { const r = await send<{ joinCode: string }>('POST', `${base}/join-code`); if (r.ok) setCode(r.data.joinCode) }}>Make a new code</Button>
      </div>
    </Dialog>
  )
}
