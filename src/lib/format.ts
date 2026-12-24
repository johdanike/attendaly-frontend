type Moment = string | undefined
const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('en-GB', options)
  return (value: Moment) => (value ? formatter.format(new Date(value)) : '—')
}
export const time = format({ hour: 'numeric', minute: '2-digit', hour12: true })
export const day = format({ weekday: 'short', day: 'numeric', month: 'short' })
export const date = format({ day: 'numeric', month: 'short', year: 'numeric' })
export const monthYear = format({ month: 'long', year: 'numeric' })
export const dateTime = (value: Moment) => (value ? `${day(value)}, ${time(value)}` : '—')

export const words = (value: string) => {
  const text = value.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}
export const fullName = (person?: { firstName: string; lastName: string }) => (person ? `${person.firstName} ${person.lastName}` : 'Former member')
export const percent = (rate: number | undefined) => (rate === undefined ? '—' : `${Math.round(rate * 100)}%`)
export const minutes = (seconds: number | undefined) =>
  seconds === undefined ? '—' : seconds < 60 ? 'under 1 min' : seconds < 3600 ? `${Math.round(seconds / 60)} min` : `${(seconds / 3600).toFixed(1)} h`

/** For date-and-time inputs, which work in the viewer's own time. */
export function toInput(value: Date) {
  return new Date(value.getTime() - value.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
export const fromInput = (value: string) => new Date(value).toISOString()

export function clock(time: string) {
  const [hours = '0', minute = '00'] = time.split(':')
  return `${Number(hours) % 12 || 12}:${minute} ${Number(hours) < 12 ? 'am' : 'pm'}`
}

/** What someone is, in the organization's own words where it has them. */
export const roleName = ({ role, roleName: own }: { role: string; roleName?: string }) => own ?? words(role)
