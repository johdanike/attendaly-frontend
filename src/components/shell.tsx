'use client'

import {
  Activity, Baby, Bell, Building2, CalendarClock, CalendarDays, ChevronsUpDown, ClipboardCheck, FileText, History, House, LogOut, MapPin, Menu, Moon, Plus, ScanLine,
  Settings, ShieldCheck, Sun, Ticket, UserRound, Users, X, type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import type { Page } from '@/lib/api'
import { fullName, dateTime } from '@/lib/format'
import type { Notification } from '@/lib/types'
import { Logo } from './brand'
import { useGet, useOrganization, useSend, useSession } from './session'
import { cn } from '@/lib/cn'
import { Avatar, Button, Dialog, Empty, IconButton, Loaded, Rows } from './ui'

interface Item { href: string; label: string; icon: LucideIcon; for?: 'manager' | 'participant' | 'operator' }
const GROUPS: [string, Item[]][] = [
  ['Workspace', [
    { href: '/app', label: 'Overview', icon: House },
    { href: '/app/scan', label: 'Scan a code', icon: ScanLine, for: 'participant' },
    { href: '/app/sessions', label: 'Attendance', icon: ClipboardCheck },
    { href: '/app/queues', label: 'Queues', icon: Ticket },
    { href: '/app/events', label: 'Events', icon: CalendarDays },
    { href: '/app/history', label: 'My attendance', icon: History, for: 'participant' },
    { href: '/app/family', label: 'My children', icon: Baby, for: 'participant' },
  ]],
  ['Manage', [
    { href: '/app/weekly', label: 'Weekly sessions', icon: CalendarClock, for: 'manager' },
    { href: '/app/visitors', label: 'Visitors', icon: UserRound, for: 'manager' },
    { href: '/app/people', label: 'People', icon: Users, for: 'manager' },
    { href: '/app/reports', label: 'Reports', icon: FileText, for: 'manager' },
    { href: '/app/places', label: 'Places', icon: MapPin, for: 'manager' },
    { href: '/app/rules', label: 'Check-in rules', icon: ShieldCheck, for: 'manager' },
    { href: '/app/activity', label: 'Activity log', icon: Activity, for: 'manager' },
  ]],
  ['Account', [
    { href: '/app/settings', label: 'Settings', icon: Settings },
    { href: '/platform', label: 'Platform super admin', icon: Building2, for: 'operator' },
  ]],
]

export function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const path = usePathname()
  const { isManager } = useOrganization()
  useEffect(() => setOpen(false), [path])
  const isHere = (href: string) => (href === '/app' ? path === href : path.startsWith(href))

  const tabs: Item[] = [
    { href: '/app', label: 'Overview', icon: House }, { href: '/app/sessions', label: 'Attendance', icon: ClipboardCheck },
    isManager ? { href: '/app/people', label: 'People', icon: Users } : { href: '/app/scan', label: 'Scan', icon: ScanLine },
    { href: '/app/queues', label: 'Queues', icon: Ticket },
  ]
  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3 focus:text-zinc-900">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 bg-brand-950 lg:block"><Navigation isHere={isHere} /></aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-brand-950/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85vw] bg-brand-950 shadow-2xl">
            <IconButton label="Close menu" icon={X} onClick={() => setOpen(false)} className="absolute top-4 right-3 text-white/70 hover:bg-white/10 hover:text-white dark:text-white/70 dark:hover:bg-white/10" />
            <Navigation isHere={isHere} />
          </aside>
        </div>
      )}
      <div className="lg:pl-68">
        <TopBar />
        <main id="main" className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-16">{children}</main>
      </div>
      <BottomTabs items={tabs} isHere={isHere}>
        <button type="button" onClick={() => setOpen(true)} className="flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-500"><Menu className="size-5" />More</button>
      </BottomTabs>
    </div>
  )
}

/** The main pages, within reach of a thumb. */
export function BottomTabs({ items, isHere, children }: { items: Pick<Item, 'href' | 'label' | 'icon'>[]; isHere: (href: string) => boolean; children?: ReactNode }) {
  return (
    <nav aria-label="Quick access" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-zinc-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden dark:border-zinc-800 dark:bg-zinc-950/95">
      {items.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={isHere(href) ? 'page' : undefined}
          className="flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-500 transition-colors aria-[current=page]:text-brand-700 dark:aria-[current=page]:text-brand-300">
          <Icon className="size-5" />{label}
        </Link>
      ))}
      {children}
    </nav>
  )
}

function Navigation({ isHere }: { isHere: (href: string) => boolean }) {
  const { user, leave } = useSession()
  const { role, isManager, isParticipant } = useOrganization()
  const allowed = (item: Item) => !item.for || { manager: isManager, participant: isParticipant, operator: user.platformOperator }[item.for]
  return (
    <div className="flex h-full flex-col gap-6 px-4 py-5">
      <Link href="/app" className="px-2"><Logo light /></Link>
      <Switcher />
      <nav aria-label="Main" className="-mx-1 flex-1 space-y-6 overflow-y-auto px-1 [scrollbar-color:transparent_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgb(255_255_255/0.25)_transparent]">
        {GROUPS.map(([label, items]) => items.some(allowed) && (
          <div key={label}>
            <p className="mb-1.5 px-3 text-xs font-medium text-white/45">{label}</p>
            <ul className="space-y-0.5">
              {items.filter(allowed).map(({ href, label: name, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} aria-current={isHere(href) ? 'page' : undefined}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/[0.07] hover:text-white aria-[current=page]:bg-white/[0.12] aria-[current=page]:text-white">
                    <Icon className="size-[18px]" />{name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-2.5 rounded-2xl bg-white/[0.07] p-2.5">
        <Avatar name={fullName(user)} src={user.pictureUrl} />
        <div className="min-w-0 flex-1 text-white">
          <p className="truncate text-[13px] font-semibold">{fullName(user)}</p>
          <p className="text-xs text-white/55">{role.charAt(0) + role.slice(1).toLowerCase()}</p>
        </div>
        <IconButton label="Sign out" icon={LogOut} onClick={() => void leave()} className="text-white/60 hover:bg-white/10 hover:text-white dark:text-white/60 dark:hover:bg-white/10" />
      </div>
    </div>
  )
}

function Switcher() {
  const { organizations, choose } = useSession()
  const { organization } = useOrganization()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2.5 text-left text-sm font-medium text-white hover:bg-white/[0.07]">
        <span className="min-w-0 flex-1 truncate">{organization.name}</span><ChevronsUpDown className="size-4 text-white/50" /><span className="sr-only">Switch organization</span>
      </button>
      {open && (
        <Dialog title="Your organizations" onClose={() => setOpen(false)}>
          <ul className="space-y-1.5">
            {organizations.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => { choose(o.id); setOpen(false); router.push('/app') }}
                  className={cn('flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left text-sm font-medium', o.id === organization.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'border-zinc-200 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800')}>
                  <span className="min-w-0 truncate">{o.name}</span><span className="text-xs text-zinc-500">{o.role.charAt(0) + o.role.slice(1).toLowerCase()}</span>
                </button>
              </li>
            ))}
          </ul>
          <Button look="outline" className="mt-4 w-full" onClick={() => router.push('/welcome')}><Plus className="size-4" />Join or create another</Button>
        </Dialog>
      )}
    </>
  )
}

function TopBar() {
  const { organization } = useOrganization()
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200 bg-zinc-50/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6 lg:px-8">
        <p className="min-w-0 flex-1 truncate font-display text-[15px] font-semibold">{organization.name}</p>
        <ThemeButton /><Notifications />
      </div>
    </header>
  )
}

export function ThemeButton({ className }: { className?: string }) {
  const [dark, setDark] = useState(false)
  useEffect(() => setDark(document.documentElement.classList.contains('dark')), [])
  return (
    <IconButton className={className} label={dark ? 'Use the light theme' : 'Use the dark theme'} icon={dark ? Sun : Moon} onClick={() => {
      document.documentElement.classList.toggle('dark', !dark)
      localStorage.setItem('attendaly.theme', dark ? 'light' : 'dark')
      setDark(!dark)
    }} />
  )
}

function Notifications() {
  const [open, setOpen] = useState(false)
  const unread = useGet<Page<Notification>>('/notifications?unreadOnly=true&size=1', { every: 30_000 })
  const some = !!unread.data?.items.length
  return (
    <>
      <span className="relative">
        <IconButton label={some ? 'Notifications, some unread' : 'Notifications'} icon={Bell} onClick={() => setOpen(true)} />
        {some && <span className="pointer-events-none absolute top-2 right-2 size-2.5 rounded-full border-2 border-zinc-50 bg-signal dark:border-zinc-950" />}
      </span>
      {open && <NotificationList onClose={() => setOpen(false)} some={some} />}
    </>
  )
}

function NotificationList({ onClose, some }: { onClose: () => void; some: boolean }) {
  const list = useGet<Page<Notification>>('/notifications?size=30')
  const { send, busy } = useSend()
  return (
    <Dialog title="Notifications" onClose={onClose}>
      <Loaded query={list}>{({ items }) => items.length === 0 ? <Empty icon={Bell} title="Nothing yet">News that concerns you shows up here.</Empty> : (
        <>
          {some && <Button look="outline" size="sm" busy={busy} onClick={() => void send('PATCH', '/notifications/read-all', undefined, { quiet: true })}>Mark all as read</Button>}
          <Rows>{items.map((n) => (
            <li key={n.id} className="flex gap-3 py-3.5">
              <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.readAt ? 'bg-zinc-200 dark:bg-zinc-700' : 'bg-signal')} />
              <div className="min-w-0 flex-1"><p className="text-sm font-medium">{n.title}</p><p className="mt-0.5 text-[13px] text-zinc-500 dark:text-zinc-400">{n.body}</p><p className="mt-1 text-xs text-zinc-400">{dateTime(n.createdAt)}</p></div>
              {!n.readAt && <Button look="ghost" size="sm" disabled={busy} onClick={() => void send('PATCH', `/notifications/${n.id}/read`, undefined, { quiet: true })}>Read</Button>}
            </li>
          ))}</Rows>
        </>
      )}</Loaded>
    </Dialog>
  )
}
