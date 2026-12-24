import { cn } from '@/lib/cn'

/** Two arcs reaching out from one point: someone, here, now. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden className={cn('size-9', className)}>
      <rect width="64" height="64" rx="18" className="fill-brand-700" />
      <g stroke="#fff" strokeWidth="5" strokeLinecap="round"><path d="M13 39a20 20 0 1 1 38 0" /><path d="M22.5 39a10.5 10.5 0 1 1 19 0" opacity=".7" /></g>
      <circle cx="32" cy="47" r="5" className="fill-signal" />
    </svg>
  )
}
export function Logo({ light }: { light?: boolean }) {
  return <span className={cn('inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight', light ? 'text-white' : 'text-zinc-900 dark:text-white')}><Mark />Attendaly</span>
}
const RADII = [170, 280, 390]
/** People on their way around: ring, starting angle, size, seconds for a full turn, colour. */
const ARRIVALS: [number, number, number, number, string][] = [
  [170, 215, 6, 100, 'fill-white'], [280, 160, 7, 160, 'fill-honey-400'],
]
/** The brand's backdrop: rings spreading from a point near the edge. Alive, a slow ripple goes out and people circle in; `ripple` leaves the people out, for behind text. */
export function Rings({ className, alive }: { className?: string; alive?: boolean | 'ripple' }) {
  return (
    <svg viewBox="0 0 800 800" fill="none" aria-hidden className={cn('pointer-events-none absolute text-white', className)}>
      {RADII.map((r, i) => <circle key={r} cx="400" cy="400" r={r} stroke="currentColor" strokeWidth="1.5" opacity={0.24 - i * 0.07} />)}
      {alive && <circle cx="400" cy="400" r="398" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" className="origin-center animate-ripple" />}
      {alive === true && ARRIVALS.map(([ring, angle, size, seconds, colour]) => (
        <g key={`${ring}-${angle}`} transform={`rotate(${angle} 400 400)`}><circle cx={400 + ring} cy="400" r={size} className={cn('origin-center animate-orbit [transform-box:view-box]', colour)} style={{ animationDuration: `${seconds}s` }} /></g>
      ))}
      <circle cx="400" cy="400" r="12" className="fill-signal" />
    </svg>
  )
}
