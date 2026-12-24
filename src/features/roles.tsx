'use client'

import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useGet, useOrganization, useSend } from '@/components/session'
import { Button, Card, CardTitle, Check, Confirm, Dialog, DialogActions, fields, IconButton, Input, Loaded, Rows, Select } from '@/components/ui'
import { ACCESS, may, mayGive } from '@/lib/access'
import { words } from '@/lib/format'
import type { Access, CustomRole, Organization, Role } from '@/lib/types'

const BUILT_IN: [Role, string][] = [['MEMBER', 'Checks in, joins queues and events'], ['USHER', 'Helps at the door: codes, visitors, child pickup'], ['ADMIN', 'Manages everything except owners'], ['OWNER', 'Manages everything']]
const list = (role: CustomRole) => role.access.map((a) => ACCESS[a].label).join(', ')

export const useRoles = () => useGet<CustomRole[]>(`/organizations/${useOrganization().organization.id}/roles`)

/** Whether the caller's own access reaches that far, as the backend also checks. */
export function mayAssign(organization: Organization, role: Role, custom?: CustomRole) {
  if (role === 'OWNER') return organization.role === 'OWNER'
  if (role === 'ADMIN') return organization.role === 'OWNER' || organization.role === 'ADMIN'
  if (role === 'USHER') return may(organization, 'GUEST_ASSIST') && may(organization, 'PRESENCE_DISPLAY')
  return !custom || mayGive(organization, custom.access)
}

/** Reads what RolePicker chose: a built-in role, or one of the organization's own by its id. */
export function chosenRole(form: HTMLFormElement) {
  const value = fields(form).role ?? 'MEMBER'
  return BUILT_IN.some(([role]) => role === value) ? { role: value } : { role: 'MEMBER', customRoleId: value }
}

export function RolePicker({ value = 'MEMBER' }: { value?: string }) {
  const { organization } = useOrganization()
  return (
    <Loaded query={useRoles()}>{(own) => (
      <Select label="Role" name="role" defaultValue={value}>
        {BUILT_IN.filter(([role]) => mayAssign(organization, role)).map(([role, hint]) => <option key={role} value={role}>{words(role)}: {hint}</option>)}
        {own.filter((r) => mayAssign(organization, 'MEMBER', r)).map((r) => <option key={r.id} value={r.id}>{r.name}: {list(r)}</option>)}
      </Select>
    )}</Loaded>
  )
}

/** Roles the organization makes for itself. */
export function Roles() {
  const { organization } = useOrganization()
  const base = `/organizations/${organization.id}/roles`
  const roles = useRoles()
  const { send, busy } = useSend()
  const [editing, setEditing] = useState<CustomRole | 'new' | null>(null)
  const [deleting, setDeleting] = useState<CustomRole | null>(null)
  return (
    <Card>
      <CardTitle title="Your own roles" hint="A member with a few extra keys."><Button look="outline" size="sm" onClick={() => setEditing('new')}><Plus className="size-4" />New role</Button></CardTitle>
      <Loaded query={roles}>{(own) => own.length > 0 ? <div className="mt-3"><Rows>{own.map((r) => (
        <li key={r.id} className="flex items-center gap-3 px-5 py-3">
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{r.name}</p><p className="text-[13px] text-zinc-500">{list(r)}</p></div>
          {mayGive(organization, r.access) && <><IconButton label={`Edit ${r.name}`} icon={Pencil} onClick={() => setEditing(r)} /><IconButton label={`Delete ${r.name}`} icon={Trash2} onClick={() => setDeleting(r)} /></>}
        </li>
      ))}</Rows></div> : <p className="px-5 pt-3 pb-5 text-sm text-zinc-500 dark:text-zinc-400">For example, a queue lead or a report reader.</p>}</Loaded>
      {editing && <RoleForm base={base} role={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
      {deleting && <Confirm title={`Delete ${deleting.name}?`} action="Delete" busy={busy} onClose={() => setDeleting(null)} onConfirm={async () => { if ((await send('DELETE', `${base}/${deleting.id}`)).ok) setDeleting(null) }}>Whoever has it stays, as a plain member.</Confirm>}
    </Card>
  )
}

function RoleForm({ base, role, onClose }: { base: string; role?: CustomRole; onClose: () => void }) {
  const { organization } = useOrganization()
  const { send, busy } = useSend()
  const [access, setAccess] = useState<Access[]>(role?.access ?? [])
  return (
    <Dialog title={role ? 'Edit role' : 'New role'} hint={role ? 'Changes apply at once to everyone who has it.' : 'They can also do everything a member can.'} onClose={onClose}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault()
        if ((await send(role ? 'PUT' : 'POST', role ? `${base}/${role.id}` : base, { name: fields(e.currentTarget).name, access })).ok) onClose()
      }}>
        <Input label="Name" name="name" defaultValue={role?.name} required maxLength={40} autoComplete="off" autoFocus />
        <fieldset className="space-y-2"><legend className="mb-1.5 text-[13px] font-medium text-zinc-700 dark:text-zinc-300">What they can do</legend>
          {(Object.keys(ACCESS) as Access[]).filter((a) => mayGive(organization, [a])).map((a) => (
            <Check key={a} label={ACCESS[a].label} hint={ACCESS[a].hint} checked={access.includes(a)} onChange={(e) => setAccess(e.target.checked ? [...access, a] : access.filter((x) => x !== a))} />
          ))}
        </fieldset>
        {access.length === 0 && <p className="text-[13px] text-zinc-500">Tick at least one.</p>}
        <DialogActions onClose={onClose} busy={busy}>Save</DialogActions>
      </form>
    </Dialog>
  )
}
