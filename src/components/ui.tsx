'use client'

import { ChevronLeft, ChevronRight, CircleAlert, Copy, LoaderCircle, X, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { ApiError } from '@/lib/api'
import { cn } from '@/lib/cn'
import { useToast } from './providers'

const LOOKS = {
  primary: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 dark:hover:text-brand-950',
  outline: 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800',
  ghost: 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
  honey: 'bg-honey-400 text-brand-950 hover:bg-honey-200',
  light: 'bg-white text-brand-800 hover:bg-brand-50',
  glass: 'border border-white/25 bg-white/10 text-white hover:bg-white/20',
}
const SIZES = { sm: 'h-9 px-3 text-[13px]', md: 'h-11 px-4 text-sm', lg: 'h-12 px-5 text-[15px]' }
type Look = { look?: keyof typeof LOOKS; size?: keyof typeof SIZES }
const buttonClass = ({ look = 'primary', size = 'md' }: Look, className?: string) =>
  cn('inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-xl font-medium transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55',
    LOOKS[look], SIZES[size], className)

export function Button({ look, size, busy, className, children, disabled, type = 'button', ...props }: ComponentProps<'button'> & Look & { busy?: boolean }) {
  return (
    <button type={type} disabled={disabled || busy} className={buttonClass({ look, size }, className)} {...props}>
      {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}
export function ButtonLink({ look, size, className, ...props }: ComponentProps<typeof Link> & Look) {
  return <Link className={buttonClass({ look, size }, className)} {...props} />
}
export function IconButton({ label, icon: Icon, className, ...props }: ComponentProps<'button'> & { label: string; icon: LucideIcon }) {
  return (
    <button type="button" aria-label={label} title={label} {...props}
      className={cn('grid size-10 shrink-0 place-items-center rounded-xl text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white', className)}>
      <Icon className="size-[18px]" />
    </button>
  )
}

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('rounded-2xl border border-zinc-200 bg-white shadow-sm shadow-zinc-900/[0.03] dark:border-zinc-800 dark:bg-zinc-900', className)} {...props} />
}
export function CardTitle({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {hint && <p className="mt-0.5 text-[13px] text-zinc-500 dark:text-zinc-400">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

export function PageTitle({ title, hint, back, children }: { title: ReactNode; hint?: ReactNode; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-[13px] font-medium text-brand-700 hover:underline dark:text-brand-300"><ChevronLeft className="size-4" />{back.label}</Link>}
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h1>
        {hint && <div className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{hint}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  )
}

const TONES = {
  plain: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300',
  brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200',
  good: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  warm: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  bad: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
}
export type Tone = keyof typeof TONES
const STATUS: Record<string, Tone> = {
  OPEN: 'good', PRESENT: 'good', SERVED: 'good', ACCEPTED: 'good', SCHEDULED: 'brand', PUBLISHED: 'brand', SERVING: 'brand', CALLED: 'warm',
  PENDING: 'warm', LATE: 'warm', EXCUSED: 'brand', ABSENT: 'bad', CANCELLED: 'bad', SKIPPED: 'bad', REVOKED: 'bad', DECLINED: 'bad', SUSPENDED: 'bad',
}
export function Badge({ tone = 'plain', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn('inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold', TONES[tone])}>{children}</span>
}
export function Status({ value }: { value: string }) {
  return <Badge tone={STATUS[value] ?? 'plain'}>{value.charAt(0) + value.slice(1).toLowerCase()}</Badge>
}

const FIELD = 'w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-base text-zinc-900 transition-colors placeholder:text-zinc-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none sm:text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white'
interface Labelled { label: string; hint?: ReactNode }
function Labelled({ id, label, hint, children }: Labelled & { id: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>}
    </div>
  )
}
export function Input({ label, hint, className, ...props }: ComponentProps<'input'> & Labelled) {
  const id = useId()
  return <Labelled id={id} label={label} hint={hint}><input id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={cn(FIELD, 'h-11', className)} {...props} /></Labelled>
}
/** Every place that sets a password uses this. The form cannot be sent until both entries are the same. */
export function NewPassword({ label = 'New password', name = 'password' }: { label?: string; name?: string }) {
  const first = useRef<HTMLInputElement>(null)
  const second = useRef<HTMLInputElement>(null)
  const compare = () => second.current?.setCustomValidity(second.current.value === first.current?.value ? '' : 'The two passwords are not the same.')
  return (
    <>
      <Input ref={first} onInput={compare} label={label} name={name} type="password" autoComplete="new-password" required minLength={8} maxLength={72} hint="At least 8 characters." />
      <Input ref={second} onInput={compare} label={`Confirm ${label.toLowerCase()}`} name="confirm" type="password" autoComplete="new-password" required maxLength={72} hint="Type it once more." />
    </>
  )
}
export function Textarea({ label, hint, ...props }: ComponentProps<'textarea'> & Labelled) {
  const id = useId()
  return <Labelled id={id} label={label} hint={hint}><textarea id={id} className={cn(FIELD, 'min-h-24 py-2.5')} {...props} /></Labelled>
}
export function Select({ label, hint, ...props }: ComponentProps<'select'> & Labelled) {
  const id = useId()
  return <Labelled id={id} label={label} hint={hint}><select id={id} className={cn(FIELD, 'h-11')} {...props} /></Labelled>
}
export function Check({ label, hint, className, ...props }: ComponentProps<'input'> & Labelled) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-200 p-3.5 has-checked:border-brand-500 has-checked:bg-brand-50/60 has-disabled:cursor-not-allowed has-disabled:opacity-55 dark:border-zinc-700 dark:has-checked:bg-brand-500/10', className)}>
      <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-brand-600" {...props} />
      <span className="min-w-0 text-sm font-medium">{label}{hint && <span className="mt-0.5 block text-[13px] font-normal text-zinc-500 dark:text-zinc-400">{hint}</span>}</span>
    </label>
  )
}
/** Reads a form as text, with empty fields left out. */
export function fields(form: HTMLFormElement) {
  const result: Record<string, string | undefined> = {}
  new FormData(form).forEach((value, name) => { if (typeof value === 'string' && value.trim()) result[name] = value.trim() })
  return result
}

export function Dialog({ title, hint, onClose, children }: { title: string; hint?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close() }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }} onMouseDown={(e) => { if (e.target === ref.current) onClose() }}
      className="max-h-[92dvh] w-[min(34rem,calc(100vw-1.5rem))] animate-rise overflow-y-auto rounded-2xl bg-white p-0 text-zinc-900 shadow-2xl dark:bg-zinc-900 dark:text-zinc-100">
      <div className="p-5 sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div><h2 className="text-lg font-semibold">{title}</h2>{hint && <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{hint}</p>}</div>
          <IconButton label="Close" icon={X} onClick={onClose} className="-mt-1.5 -mr-2" />
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function DialogActions({ onClose, busy, children, danger }: { onClose: () => void; busy: boolean; children: ReactNode; danger?: boolean }) {
  return (
    <div className="mt-6 flex justify-end gap-2">
      <Button look="outline" onClick={onClose}>Back</Button>
      <Button type="submit" look={danger ? 'danger' : 'primary'} busy={busy}>{children}</Button>
    </div>
  )
}
/** Asks before something that is hard to take back. */
export function Confirm({ title, children, action, busy, onClose, onConfirm }: { title: string; children: ReactNode; action: string; busy: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onConfirm() }}>
        <div className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{children}</div>
        <DialogActions onClose={onClose} busy={busy} danger>{action}</DialogActions>
      </form>
    </Dialog>
  )
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return <p role="status" className="flex items-center justify-center gap-2.5 p-10 text-sm text-zinc-500"><LoaderCircle className="size-5 animate-spin text-brand-600" aria-hidden />{label}…</p>
}
export function Failure({ error, retry }: { error: Error; retry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 p-8 text-center">
      <CircleAlert className="size-7 text-rose-500" aria-hidden />
      <p className="max-w-sm text-sm text-zinc-600 dark:text-zinc-300">{error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'}</p>
      {retry && <Button look="outline" size="sm" onClick={retry}>Try again</Button>}
    </div>
  )
}
export function Empty({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"><Icon className="size-6" /></span>
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
/** Loading, failure or the content, whichever fits. */
export function Loaded<T>({ query, children }: { query: { data?: T; error: Error | null; refetch: () => unknown }; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data)
  return query.error ? <Failure error={query.error} retry={() => void query.refetch()} /> : <Loading />
}

export function Rows({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">{children}</ul>
}
export function Pager({ page, hasNext, onPage }: { page: number; hasNext: boolean; onPage: (page: number) => void }) {
  if (page === 0 && !hasNext) return null
  return (
    <nav aria-label="Pages" className="flex items-center justify-between border-t border-zinc-100 px-5 py-3 text-[13px] text-zinc-500 dark:border-zinc-800">
      <Button look="ghost" size="sm" disabled={page === 0} onClick={() => onPage(page - 1)}><ChevronLeft className="size-4" />Previous</Button>
      Page {page + 1}
      <Button look="ghost" size="sm" disabled={!hasNext} onClick={() => onPage(page + 1)}>Next<ChevronRight className="size-4" /></Button>
    </nav>
  )
}
export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (value: T) => void }) {
  return (
    <div role="group" className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-zinc-100 p-1 [scrollbar-width:none] max-sm:gap-0 dark:bg-zinc-800">
      {options.map(([key, label]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}
          className={cn('h-9 shrink-0 rounded-lg px-3.5 text-[13px] font-medium transition-colors max-sm:px-[11px]', key === value ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-white' : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white')}>
          {label}
        </button>
      ))}
    </div>
  )
}
/** Their picture, or their initials when there is none or it does not load. */
export function Avatar({ name, src, large }: { name: string; src?: string; large?: boolean }) {
  const [broken, setBroken] = useState<string>()
  const initials = name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  const shape = cn('shrink-0 rounded-full', large ? 'size-20 text-2xl' : 'size-9 text-xs')
  if (src && src !== broken) return <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setBroken(src)} className={cn(shape, 'bg-brand-100 object-cover dark:bg-brand-900')} />
  return <span aria-hidden className={cn(shape, 'grid place-items-center bg-brand-100 font-semibold text-brand-800 dark:bg-brand-900 dark:text-brand-100')}>{initials}</span>
}
export function Code({ children, large }: { children: string; large?: boolean }) {
  const toast = useToast()
  return (
    <button type="button" onClick={() => void navigator.clipboard?.writeText(children).then(() => toast('Copied.'), () => toast('Your browser did not allow copying. Please write it down.', true))} aria-label={`Copy ${children}`}
      className={cn('inline-flex items-center gap-3 rounded-xl border border-dashed border-brand-400 bg-brand-50 font-display font-semibold tracking-[0.18em] text-brand-900 dark:bg-brand-500/10 dark:text-brand-100', large ? 'relative w-full justify-center px-9 py-4 text-2xl sm:text-3xl' : 'px-3.5 py-2 text-base')}>
      <span className={cn(large && '-mr-[0.18em]')}>{children}</span><Copy className={cn('size-4 opacity-60', large && 'absolute right-3')} aria-hidden />
    </button>
  )
}
