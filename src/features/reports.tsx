'use client'

import { ChevronLeft, ChevronRight, Download, FileText, X } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { DailyChart, everyDay } from '@/components/daily-chart'
import { useDownload, useGet } from '@/components/session'
import { Button, Card, CardTitle, Empty, IconButton, Input, Loaded, PageTitle, Pager, Rows, Select, Status, Tabs } from '@/components/ui'
import type { Page } from '@/lib/api'
import { date, dateTime, fullName, monthYear, words } from '@/lib/format'
import { monthsBetween, periodAround, step, today, type PeriodKind } from '@/lib/period'
import type { Report, ReportLine, ReportSection, SectionReport } from '@/lib/types'

const SECTIONS: Record<ReportSection, { label: string; people: string; occasion: string }> = {
  MEMBERS: { label: 'Members', people: 'took part', occasion: 'session' },
  VISITORS: { label: 'Visitors and children', people: 'came', occasion: 'session' },
  EVENTS: { label: 'Events', people: 'checked in', occasion: 'event' },
  QUEUES: { label: 'Queues', people: 'served', occasion: 'queue' },
}
const KINDS: [PeriodKind | 'custom', string][] = [['day', 'Day'], ['month', 'Month'], ['quarter', 'Quarter'], ['year', 'Year'], ['custom', 'Custom']]
const FORMATS: [string, string][] = [['PDF', 'PDF'], ['XLSX', 'Excel'], ['CSV', 'CSV']]

/** Everything the filters say, as the backend wants it. A single occasion counts with its whole history. */
function useFilters() {
  const router = useRouter()
  const occasion = useSearchParams().get('occasion')
  const [kind, setKind] = useState<PeriodKind | 'custom'>('month')
  const [at, setAt] = useState(today)
  const [custom, setCustom] = useState(() => ({ from: periodAround('month', today()).from, to: today() }))
  const [section, setSection] = useState<ReportSection | ''>('')
  const [status, setStatus] = useState('')
  const period = kind === 'custom' ? { ...custom, label: '' } : periodAround(kind, at)
  const query = new URLSearchParams({ zone: Intl.DateTimeFormat().resolvedOptions().timeZone })
  if (occasion) query.set('occasionId', occasion)
  else { query.set('from', period.from); query.set('to', period.to) }
  if (section) query.set('section', section)
  if (status) query.set('status', status)
  return {
    occasion, kind, setKind, at, setAt, custom, setCustom, section, status, setStatus, period, query: query.toString(),
    ready: !!period.from && !!period.to && period.from <= period.to,
    pickSection: (next: ReportSection | '') => { setSection(next); setStatus('') },
    pickOccasion: (id: string | null) => router.push(id ? `/app/reports?occasion=${id}` : '/app/reports'),
  }
}
type Filters = ReturnType<typeof useFilters>

export function Reports() {
  const filters = useFilters()
  const report = useGet<Report>(filters.ready ? `/reports?${filters.query}` : null)
  const { download, busy } = useDownload()
  const found = report.data?.sections.some((s) => s.totals.total > 0)
  const name = filters.occasion ? report.data?.sections.flatMap((s) => s.occasions)[0]?.name ?? 'One occasion' : null
  return (
    <>
      <PageTitle title="Reports" hint="See what happened, then download it.">
        {FORMATS.map(([format, label]) => <Button key={format} look="outline" disabled={!found} busy={busy === format} onClick={() => void download(`/reports/export?format=${format}&${filters.query}`, format)}><Download className="size-4" />{label}</Button>)}
      </PageTitle>
      <Card className="space-y-4 p-5">
        {name ? <p className="flex items-center gap-2 text-sm"><span className="font-medium">{name}</span><Button look="ghost" size="sm" onClick={() => filters.pickOccasion(null)}><X className="size-4" />Show everything</Button></p> : <PeriodPicker {...filters} />}
        <SectionPicker {...filters} report={report.data} />
      </Card>
      {!filters.ready ? <Card><Empty icon={FileText} title="Choose both dates">The first must come before the last.</Empty></Card>
        : <Loaded query={report}>{(r) => found ? r.sections.filter((s) => s.totals.total > 0).map((s) => <Section key={s.section + filters.query} section={s} report={r} filters={filters} />)
          : <Card><Empty icon={FileText} title="Nothing in this period">Try a longer one, or another filter.</Empty></Card>}</Loaded>}
    </>
  )
}

function PeriodPicker({ kind, setKind, at, setAt, custom, setCustom, period }: Filters) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Tabs value={kind} options={KINDS} onChange={setKind} />
      {kind === 'custom' ? (
        <div className="flex gap-3">
          <Input label="From" type="date" max={custom.to} value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} />
          <Input label="To" type="date" min={custom.from} value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} />
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <IconButton label="Earlier" icon={ChevronLeft} onClick={() => setAt(step(kind, at, -1))} />
          <p aria-live="polite" className="min-w-32 text-center text-sm font-semibold">{period.label}</p>
          <IconButton label="Later" icon={ChevronRight} disabled={period.to >= today()} onClick={() => setAt(step(kind, at, 1))} />
        </div>
      )}
    </div>
  )
}

function SectionPicker({ section, pickSection, status, setStatus, report }: Filters & { report?: Report }) {
  const statuses = report?.sections.find((s) => s.section === section)?.statuses.map((s) => s.status) ?? []
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
      <Select label="Show" value={section} onChange={(e) => pickSection(e.target.value as ReportSection | '')}>
        <option value="">Everything</option>{Object.entries(SECTIONS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
      </Select>
      {section && <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">Any</option>{[...new Set([...statuses, ...(status ? [status] : [])])].map((s) => <option key={s} value={s}>{words(s)}</option>)}
      </Select>}
    </div>
  )
}

function Section({ section: s, report, filters }: { section: SectionReport; report: Report; filters: Filters }) {
  const [tab, setTab] = useState<'overview' | 'records'>('overview')
  const { label, people, occasion } = SECTIONS[s.section]
  return (
    <Card>
      <CardTitle title={label} hint={`${s.totals.attended.toLocaleString()} ${people}${s.totals.people ? `, ${s.totals.people.toLocaleString()} different members` : ''}`}>
        <Tabs value={tab} options={[['overview', 'Overview'], ['records', `Records (${s.totals.total.toLocaleString()})`]]} onChange={setTab} />
      </CardTitle>
      {tab === 'records' ? <Records section={s.section} filters={filters} /> : (
        <div className="space-y-6 p-5">
          <dl className="flex flex-wrap gap-x-8 gap-y-3">{s.statuses.map((x) => <div key={x.status}><dt className="text-[13px] text-zinc-500 dark:text-zinc-400">{words(x.status)}</dt><dd className="font-display text-2xl font-semibold tabular-nums">{x.total.toLocaleString()}</dd></div>)}</dl>
          {report.from && report.to && report.from !== report.to && (report.monthly
            ? <DailyChart days={monthsBetween(report.from, report.to).map((day) => ({ day, total: s.periods.find((p) => p.start === day)?.attended ?? 0 }))} unit="Took part" name={monthYear} />
            : <DailyChart days={everyDay(report.from, report.to, s.periods.map((p) => ({ day: p.start, total: p.attended })))} unit="Took part" />)}
          {!filters.occasion && <Occasions section={s} occasion={occasion} onPick={filters.pickOccasion} />}
        </div>
      )}
    </Card>
  )
}

function Occasions({ section, occasion, onPick }: { section: SectionReport; occasion: string; onPick: (id: string) => void }) {
  const [all, setAll] = useState(false)
  const list = all ? section.occasions : section.occasions.slice(0, 5)
  return (
    <div>
      <h3 className="text-sm font-semibold">By {occasion}</h3>
      <div className="-mx-5 mt-1"><Rows>{list.map((o) => (
        <li key={o.id}><button type="button" onClick={() => onPick(o.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{o.name}</span><span className="text-[13px] text-zinc-500">{date(o.at)}</span></span>
          <span className="text-sm tabular-nums">{o.attended.toLocaleString()}<span className="text-zinc-500"> of {o.total.toLocaleString()}</span></span>
        </button></li>
      ))}</Rows></div>
      {section.occasions.length > 5 && <Button look="ghost" size="sm" className="mt-2" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${section.occasions.length}`}</Button>}
    </div>
  )
}

function Records({ section, filters }: { section: ReportSection; filters: Filters }) {
  const [page, setPage] = useState(0)
  useEffect(() => setPage(0), [filters.query])
  const records = useGet<Page<ReportLine>>(`/reports/records/${section}?size=25&page=${page}&${filters.query}`)
  return (
    <div className="mt-3"><Loaded query={records}>{({ items, hasNext }) => <><Rows>{items.map(({ user, details: d }) => (
      <li key={d.id} className="flex items-center gap-3 px-5 py-3.5">
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{d.userId ? fullName(user) : d.name}</p>
          <p className="text-[13px] text-zinc-500">{[d.occasion, d.type, dateTime(d.startedAt ?? d.at)].filter(Boolean).join(', ')}</p></div>
        {d.status !== 'CHECKED_IN' && <Status value={d.status} />}
      </li>
    ))}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></>}</Loaded></div>
  )
}
