'use client'

import { Building2, KeyRound, Mail } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Logo } from '@/components/brand'
import { useGet, useSend, useSession } from '@/components/session'
import { Button, ButtonLink, Card, CardTitle, fields, Input, Loaded, Select } from '@/components/ui'
import { date, words } from '@/lib/format'
import { forgetJoinCode, keptJoinCode } from '@/lib/join'
import type { Invitation, Organization } from '@/lib/types'

export const ORGANIZATION_TYPES = ['CHURCH', 'SCHOOL', 'UNIVERSITY', 'COMPANY', 'HOSPITAL', 'EVENT_ORGANIZER', 'GOVERNMENT', 'TRAINING_CENTER', 'OTHER']
const slugOf = (name: string) => name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)

/** Where people without an organization start, and where invitation emails lead. */
export function Welcome() {
  const router = useRouter()
  const { user, organizations, choose, leave } = useSession()
  const invitations = useGet<Invitation[]>('/invitations')
  const { send, busy } = useSend()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState<string>()
  const [code, setCode] = useState('')
  useEffect(() => setCode(keptJoinCode()), [])
  const enter = (id: string) => { forgetJoinCode(); choose(id); router.push('/app') }

  return (
    <div className="mx-auto min-h-dvh max-w-5xl px-4 py-6 sm:px-6">
      <header className="flex items-center justify-between"><Logo /><div className="flex gap-2">{user.platformOperator && <ButtonLink look="outline" size="sm" href="/platform">Platform super admin</ButtonLink>}<Button look="ghost" size="sm" onClick={() => void leave()}>Sign out</Button></div></header>
      <main className="mt-10 animate-rise sm:mt-16">
        <h1 className="text-3xl font-semibold tracking-tight">Hello, {user.firstName}</h1>
        <p className="mt-2 text-zinc-500 dark:text-zinc-400">{organizations.length ? 'Join another organization, or start one.' : 'Join your organization, or start one.'}</p>
        {organizations.length > 0 && <ButtonLink href="/app" look="outline" className="mt-5">Go to {organizations[0]!.name}</ButtonLink>}

        <Loaded query={invitations}>{(list) => list.length > 0 && (
          <Card className="mt-8">
            <CardTitle title="You are invited" hint="They see your name only if you accept." />
            <ul className="divide-y divide-zinc-100 p-5 pt-2 dark:divide-zinc-800">
              {list.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-3 py-3.5">
                  <Mail className="size-5 text-brand-600" />
                  <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{i.organizationName}</p><p className="text-[13px] text-zinc-500">As {i.roleName ?? i.role.toLowerCase()}. Open until {date(i.expiresAt)}</p></div>
                  <Button look="outline" size="sm" disabled={busy} onClick={() => void send('POST', `/invitations/${i.id}/decline`)}>Decline</Button>
                  <Button size="sm" disabled={busy} onClick={async () => { const r = await send<Organization>('POST', `/invitations/${i.id}/accept`); if (r.ok) enter(r.data.id) }}>Accept</Button>
                </li>
              ))}
            </ul>
          </Card>
        )}</Loaded>

        <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <KeyRound className="size-6 text-brand-600" /><h2 className="mt-4 text-lg font-semibold">Join with a code</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{code && code === keptJoinCode() ? 'Your code is filled in. Join when you are ready.' : 'Ask your organization for it.'}</p>
            <form className="mt-5 space-y-4" onSubmit={async (e) => { e.preventDefault(); const r = await send<Organization>('POST', '/organizations/join', fields(e.currentTarget)); if (r.ok) enter(r.data.id) }}>
              <Input label="Join code" name="joinCode" value={code} onChange={(e) => setCode(e.target.value)} required maxLength={20} autoComplete="off" autoCapitalize="characters" />
              <Button type="submit" busy={busy} className="w-full">Join</Button>
            </form>
          </Card>
          <Card className="p-5 sm:p-6">
            <Building2 className="size-6 text-brand-600" /><h2 className="mt-4 text-lg font-semibold">Start an organization</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">You run it and invite others.</p>
            <form className="mt-5 space-y-4" onSubmit={async (e) => {
              e.preventDefault()
              const r = await send<Organization>('POST', '/organizations', { ...fields(e.currentTarget), name: name.trim(), slug: slug ?? slugOf(name) })
              if (r.ok) enter(r.data.id)
            }}>
              <Input label="Name" required maxLength={200} value={name} onChange={(e) => setName(e.target.value)} />
              <Input label="Short name" required minLength={3} maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug ?? slugOf(name)} onChange={(e) => setSlug(e.target.value)} hint="Must be unique. Small letters, digits and hyphens." />
              <Select label="Type" name="type" defaultValue="CHURCH">{ORGANIZATION_TYPES.map((t) => <option key={t} value={t}>{words(t)}</option>)}</Select>
              <Button type="submit" busy={busy} className="w-full">Create organization</Button>
            </form>
          </Card>
        </div>
      </main>
    </div>
  )
}
