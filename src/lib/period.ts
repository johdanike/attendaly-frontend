export type PeriodKind = 'day' | 'month' | 'quarter' | 'year'
export interface Period { from: string; to: string; label: string }

const iso = (date: Date) => date.toISOString().slice(0, 10)
const utc = (year: number, month: number, day = 1) => new Date(Date.UTC(year, month, day))
const MONTHS = { month: 1, quarter: 3, year: 12 }

/** The viewer's own date, as the backend expects dates. */
export function today(now = new Date()) {
  return iso(utc(now.getFullYear(), now.getMonth(), now.getDate()))
}

/** The day, month, quarter or year around a date. */
export function periodAround(kind: PeriodKind, date: string): Period {
  const at = new Date(date)
  const name = (options: Intl.DateTimeFormatOptions, day = at) => new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(day)
  if (kind === 'day') return { from: date, to: date, label: name({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) }
  const months = MONTHS[kind]
  const first = Math.floor(at.getUTCMonth() / months) * months
  const year = at.getUTCFullYear()
  const label = kind === 'year' ? String(year) : kind === 'month' ? name({ month: 'long', year: 'numeric' }) : `Q${first / 3 + 1} ${year}`
  return { from: iso(utc(year, first)), to: iso(utc(year, first + months, 0)), label }
}

/** The first of every month from one date to another, so quiet months are not left out. */
export function monthsBetween(from: string, to: string): string[] {
  const months: string[] = []
  for (let at = periodAround('month', from).from; at <= to; at = step('month', at, 1)) months.push(at)
  return months
}

/** A date in the period before (-1) or after (1). */
export function step(kind: PeriodKind, date: string, by: 1 | -1): string {
  const at = new Date(date)
  if (kind === 'day') return iso(utc(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate() + by))
  return iso(utc(at.getUTCFullYear(), at.getUTCMonth() + by * MONTHS[kind]))
}
