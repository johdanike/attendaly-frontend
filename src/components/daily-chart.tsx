'use client'

import { useState, type KeyboardEvent } from 'react'
import { day as dayLabel } from '@/lib/format'

export interface DayTotal { day: string; total: number }

/** Every day of the period, with zero for those the backend left out. */
export function everyDay(from: string, to: string, known: DayTotal[]): DayTotal[] {
  const totals = new Map(known.map((d) => [d.day, d.total]))
  const days: DayTotal[] = []
  for (let at = Date.parse(from); at <= Date.parse(to); at += 86_400_000) {
    const day = new Date(at).toISOString().slice(0, 10)
    days.push({ day, total: totals.get(day) ?? 0 })
  }
  return days
}

/** One column a day, or a month when `name` says so. Point at a day, or use the arrow keys, to read it; the table below has them all. */
export function DailyChart({ days, unit, name = dayLabel }: { days: DayTotal[]; unit: string; name?: (day: string | undefined) => string }) {
  const [at, setAt] = useState<number | null>(null)
  const top = Math.max(1, ...days.map((d) => d.total))
  const chosen = at === null ? undefined : days[at]
  const move = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    setAt((now) => Math.min(days.length - 1, Math.max(0, (now ?? (step > 0 ? -1 : days.length)) + step)))
  }
  return (
    <figure>
      <div className="flex h-6 items-baseline justify-between text-[13px] text-zinc-500 dark:text-zinc-400">
        <p aria-live="polite">{chosen ? <><strong className="text-zinc-900 dark:text-white">{chosen.total.toLocaleString()}</strong>, {name(chosen.day)}</> : `Busiest: ${top === 1 && days.every((d) => !d.total) ? 0 : top.toLocaleString()}`}</p>
      </div>
      <div tabIndex={0} role="group" aria-label={`${unit} over time. Use the arrow keys to read them.`} onKeyDown={move} onBlur={() => setAt(null)} onPointerLeave={() => setAt(null)}
        onPointerMove={(e) => { const box = e.currentTarget.getBoundingClientRect(); setAt(Math.min(days.length - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * days.length)))) }}
        className="mt-2 flex h-44 touch-pan-y items-end border-b border-zinc-300 dark:border-zinc-700">
        {days.map((d, i) => (
          <span key={d.day} className="flex h-full min-w-0 flex-1 items-end justify-center px-px">
            <span style={{ height: `${(d.total / top) * 100}%` }} className={`w-full max-w-6 origin-bottom animate-grow rounded-t transition-colors ${i === at ? 'bg-brand-700 dark:bg-brand-300' : 'bg-brand-500 dark:bg-brand-400'} ${d.total ? 'min-h-0.5' : ''}`} />
          </span>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-zinc-500 dark:text-zinc-400"><span>{name(days[0]?.day)}</span>{days.length > 1 && <span>{name(days.at(-1)?.day)}</span>}</div>
      <details className="mt-4 text-[13px]">
        <summary className="font-medium text-brand-700 dark:text-brand-300">See as a table</summary>
        <div className="mt-3 max-h-64 overflow-y-auto"><table className="w-full"><thead className="text-left text-zinc-500"><tr><th className="py-1.5 font-medium">When</th><th className="py-1.5 text-right font-medium">{unit}</th></tr></thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">{[...days].reverse().map((d) => <tr key={d.day}><td className="py-1.5">{name(d.day)}</td><td className="py-1.5 text-right tabular-nums">{d.total.toLocaleString()}</td></tr>)}</tbody></table></div>
      </details>
    </figure>
  )
}
