'use client'

import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { matching, onlyMatch, type Option } from '@/lib/options'
import { Input } from './ui'

/**
 * A list to choose from by typing. The arrow keys, Enter and Escape work, and leaving the field fills in the rest of a
 * name that can only mean one thing. The form gets the option's value under {@link name}.
 */
export function Combobox({ label, name, options, defaultValue = '', placeholder, hint, required, disabled }: {
  label: string; name: string; options: Option[]; defaultValue?: string; placeholder?: string; hint?: ReactNode; required?: boolean; disabled?: boolean
}) {
  const [value, setValue] = useState(defaultValue)
  const [text, setText] = useState<string | null>(null) // what is being typed; null shows the chosen one
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const box = useRef<HTMLDivElement>(null)
  const list = useId()
  const shown = matching(options, text ?? '')
  const typed = text ?? options.find((o) => o.value === value)?.label ?? ''
  const unknown = text !== null && text.trim() !== '' && !value

  useEffect(() => {
    box.current?.querySelector('input')?.setCustomValidity(unknown ? 'Choose one from the list, or leave this empty.' : '')
  }, [unknown])
  useEffect(() => { box.current?.querySelector('[data-active=true]')?.scrollIntoView({ block: 'nearest' }) }, [active])

  function choose(option: Option) {
    setValue(option.value); setText(null); setOpen(false); setActive(-1)
  }
  function leave() {
    setOpen(false); setActive(-1)
    const match = text === null ? undefined : onlyMatch(options, text)
    if (match) choose(match)
    else if (text?.trim() === '') setText(null)
  }
  return (
    <div ref={box} className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) leave() }}>
      <Input label={label} hint={hint} required={required} disabled={disabled} value={typed} placeholder={placeholder} autoComplete="off" className="pr-10"
        role="combobox" aria-expanded={open} aria-controls={list} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${list}-${active}` : undefined}
        onFocus={(e) => { setOpen(true); e.target.select() }} onClick={() => setOpen(true)}
        onChange={(e) => { setText(e.target.value); setValue(''); setOpen(true); setActive(e.target.value.trim() ? 0 : -1) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault(); setOpen(true)
            if (shown.length) setActive((active + (e.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1) + shown.length) % shown.length)
          } else if (e.key === 'Enter' && open && shown[active]) { e.preventDefault(); choose(shown[active]) }
          else if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(false) }
        }} />
      <ChevronDown aria-hidden className="pointer-events-none absolute top-[2.35rem] right-3.5 size-4 text-zinc-400" />
      <input type="hidden" name={name} value={value} />
      {/* In the flow of the page rather than over it, so a dialog can never cut it off */}
      {open && options.length > 0 && (
        <ul id={list} role="listbox" aria-label={label} className="mt-1.5 max-h-48 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-700 dark:bg-zinc-900">
          {shown.map((o, i) => (
            <li key={o.value} id={`${list}-${i}`} role="option" aria-selected={o.value === value} data-active={i === active}
              onPointerDown={(e) => e.preventDefault()} onClick={() => choose(o)}
              className={cn('flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800', i === active && 'bg-zinc-100 dark:bg-zinc-800')}>
              <span className="min-w-0"><span className="block truncate">{o.label}</span>{o.detail && <span className="block truncate text-xs text-zinc-500">{o.detail}</span>}</span>{o.value === value && <Check className="size-4 shrink-0 text-brand-600 dark:text-brand-300" />}
            </li>
          ))}
          {shown.length === 0 && <li className="px-3 py-2.5 text-sm text-zinc-500">Nothing matches.</li>}
        </ul>
      )}
    </div>
  )
}
