'use client'

import { Baby, CalendarDays, ClipboardCheck, ScanLine, Ticket, UserPlus, Users, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Rings } from '@/components/brand'
import { useAll, useGet, useOrganization, useSession } from '@/components/session'
import { ButtonLink, Card, CardTitle, Empty, Loaded, PageTitle, Rows, Tabs } from '@/components/ui'
import type { Page } from '@/lib/api'
import { checkInPath } from '@/lib/check-in'
import { date, dateTime, minutes, percent, time } from '@/lib/format'
import type { Analytics, AttendanceSession, Location, Policy } from '@/lib/types'
import { SessionRow } from './sessions'

export function Overview() {
  const { user } = useSession()
  const { organization, showsCodes, takesPart, can } = useOrganization()
  const manages = can('ATTENDANCE_MANAGE')
  const sessions = useGet<Page<AttendanceSession>>('/attendance/sessions?size=50', { every: 30_000 })
  const now = Date.now()
  const open = sessions.data?.items.filter((s) => s.status === 'OPEN') ?? []
  const next = (sessions.data?.items ?? []).filter((s) => s.status === 'SCHEDULED' && Date.parse(s.endsAt) > now).sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const live = open[0]

  return (
    <>
      <PageTitle title={`Hello, ${user.firstName}`} hint={manages ? `Today at ${organization.name}` : organization.name} />

      {live && (
        <section className="relative animate-rise overflow-hidden rounded-3xl bg-brand-800 p-6 text-white sm:p-8">
          <Rings className="-top-44 -right-52 size-[34rem]" />
          <div className="relative">
            <p className="text-sm font-medium text-signal">Open now{live.closesAt ? `, until ${time(live.closesAt)}` : ''}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">{live.name}</h2>
            <p className="mt-1.5 text-sm text-white/70">{dateTime(live.startsAt)} to {time(live.endsAt)}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {takesPart && <ButtonLink look="light" href={checkInPath('session', live.id, organization.id)}>Check in</ButtonLink>}
              {showsCodes && live.presencePolicyId && <ButtonLink look={takesPart ? 'glass' : 'light'} href={`/display/session/${live.id}`}>Show the code</ButtonLink>}
              {can('GUEST_ASSIST') && <ButtonLink look="glass" href={`/app/sessions/${live.id}`}>Open the session</ButtonLink>}
            </div>
          </div>
        </section>
      )}

      {can('PRESENCE_MANAGE') && can('LOCATION_MANAGE') && manages && <GettingStarted hasSessions={!!sessions.data?.items.length} loaded={!!sessions.data} />}
      {can('ANALYTICS_VIEW') && <Numbers />}

      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardTitle title="Coming up"><ButtonLink look="ghost" size="sm" href="/app/sessions">All sessions</ButtonLink></CardTitle>
          <Loaded query={sessions}>{() => [...open.slice(1), ...next].length ? <Rows>{[...open.slice(1), ...next].slice(0, 5).map((s) => <SessionRow key={s.id} session={s} />)}</Rows>
            : <Empty icon={ClipboardCheck} title="Nothing planned">{manages ? 'Create a session, once or every week.' : 'New sessions will show up here.'}</Empty>}</Loaded>
        </Card>
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold">Quick actions</h2>
          <div className="mt-4 grid gap-2">
            {takesPart && <Quick href="/app/scan" icon={ScanLine} label="Scan a code" />}
            {takesPart && <Quick href="/app/family" icon={Baby} label="My children" />}
            {can('MEMBER_MANAGE') && <Quick href="/app/people" icon={UserPlus} label="Invite people" />}
            {manages && <Quick href="/app/visitors" icon={Users} label="See visitors" />}
            <Quick href="/app/queues" icon={Ticket} label="Queues" />
            <Quick href="/app/events" icon={CalendarDays} label="Events" />
          </div>
        </Card>
      </div>
    </>
  )
}

function Quick({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  return <ButtonLink look="outline" href={href} className="justify-start"><Icon className="size-4 text-brand-600 dark:text-brand-300" />{label}</ButtonLink>
}

const RANGES: [string, string][] = [['7', '7 days'], ['30', '30 days'], ['90', '90 days']]

function Numbers() {
  const [days, setDays] = useState('30')
  const from = new Date(Date.now() - (Number(days) - 1) * 86_400_000).toISOString().slice(0, 10)
  const numbers = useGet<Analytics>(`/analytics/summary?from=${from}&to=${new Date().toISOString().slice(0, 10)}`)
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">In numbers</h2><Tabs value={days} options={RANGES} onChange={setDays} /></div>
      <Loaded query={numbers}>{(n) => (
        <div className="grid gap-4 md:grid-cols-3">
          <Group icon={ClipboardCheck} title="Attendance" main={n.attendanceCheckIns} unit="members checked in" lines={[
            ['Came late', percent(n.lateRate)], ['Visitors and children', n.guestCheckIns], ['First-time visitors', n.guestFirstVisits], ['Busiest day', date(n.peakAttendanceDay)]]} />
          <Group icon={Ticket} title="Queues" main={n.queueServed} unit="people served" lines={[
            ['Joined', n.queueJoins], ['Left before their turn', percent(n.queueAbandonmentRate)], ['Average wait', minutes(n.averageWaitSeconds)], ['Average service', minutes(n.averageServiceSeconds)]]} />
          <Group icon={CalendarDays} title="Events and proof" main={n.eventCheckIns} unit="event check-ins" lines={[
            ['Proved they were there', n.presencesVerified], ['Failed attempts', percent(n.verificationFailureRate)]]} />
        </div>
      )}</Loaded>
    </section>
  )
}

function Group({ icon: Icon, title, main, unit, lines }: { icon: LucideIcon; title: string; main: number; unit: string; lines: [string, string | number][] }) {
  return (
    <Card className="p-5">
      <p className="flex items-center gap-2 text-[13px] font-medium text-zinc-500 dark:text-zinc-400"><Icon className="size-4 text-brand-600 dark:text-brand-300" />{title}</p>
      <p className="mt-3 font-display text-4xl font-semibold tracking-tight">{main.toLocaleString()}</p><p className="text-[13px] text-zinc-500">{unit}</p>
      <dl className="mt-4 space-y-2 border-t border-zinc-100 pt-4 text-[13px] dark:border-zinc-800">{lines.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-zinc-500 dark:text-zinc-400">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
    </Card>
  )
}

/** Goes away by itself once each step is done. */
function GettingStarted({ hasSessions, loaded }: { hasSessions: boolean; loaded: boolean }) {
  const places = useAll<Location>('/locations')
  const rules = useAll<Policy>('/presence/policies')
  if (!loaded || !places.data || !rules.data || (rules.data.length > 0 && hasSessions)) return null
  const steps: [string, string, string, boolean][] = [
    ['Add your place', 'Only if people must be nearby to check in.', '/app/places', places.data.length > 0],
    ['Choose how people check in', 'Scan a code, type one, be nearby, or a mix.', '/app/rules', rules.data.length > 0],
    ['Create your first session', 'Once, or every week by itself.', '/app/sessions', hasSessions],
  ]
  return (
    <Card>
      <CardTitle title="Get ready for your first check-in" />
      <ol className="grid gap-3 p-5 md:grid-cols-3">
        {steps.map(([title, hint, href, done]) => (
          <li key={href} className="flex flex-col items-start rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
            <h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 mb-4 text-[13px] text-zinc-500 dark:text-zinc-400">{hint}</p>
            {done ? <span className="mt-auto text-[13px] font-medium text-emerald-600 dark:text-emerald-400">Done</span> : <ButtonLink look="outline" size="sm" href={href} className="mt-auto">Start</ButtonLink>}
          </li>
        ))}
      </ol>
    </Card>
  )
}
