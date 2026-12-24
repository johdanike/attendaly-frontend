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
/** The brand's backdrop: rings spreading from a point near the edge. */
export function Rings({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 800 800" fill="none" aria-hidden className={cn('pointer-events-none absolute text-white', className)}>
      {[90, 170, 250, 330, 395].map((r, i) => <circle key={r} cx="400" cy="400" r={r} stroke="currentColor" strokeWidth="1.5" opacity={0.3 - i * 0.05} />)}
      <circle cx="400" cy="400" r="12" className="fill-signal" />
    </svg>
  )
}
