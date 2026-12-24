'use client'

import { Building2, ChartColumn, House, LogOut, MailWarning, Users } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { Logo } from './brand'
import { useSession } from './session'
import { BottomTabs, ThemeButton } from './shell'
import { ButtonLink, Card, Empty, IconButton } from './ui'

const PAGES = [
  { href: '/platform', label: 'Numbers', icon: ChartColumn },
  { href: '/platform/organizations', label: 'Organizations', icon: Building2 },
  { href: '/platform/users', label: 'People', icon: Users },
  { href: '/platform/delivery', label: 'Delivery', icon: MailWarning },
]

/** For the people who run Attendaly itself. The backend checks each request; this only keeps others from an empty page. */
export function PlatformShell({ children }: { children: ReactNode }) {
  const path = usePathname()
  const { user, leave } = useSession()
  const isHere = (href: string) => (href === '/platform' ? path === href : path.startsWith(href))
  if (!user.platformOperator) {
    return <main className="mx-auto max-w-lg px-4 pt-24"><Card><Empty icon={House} title="Nothing for you here" action={<ButtonLink look="outline" href="/app">Go to your organization</ButtonLink>}>This page is for the people who run Attendaly.</Empty></Card></main>
  }
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 bg-brand-950 text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6 lg:px-8">
          <Link href="/platform" aria-label="Attendaly, numbers"><Logo light /></Link>
          <nav aria-label="Platform" className="ml-6 hidden flex-1 gap-1 lg:flex">
            {PAGES.map(({ href, label }) => <Link key={href} href={href} aria-current={isHere(href) ? 'page' : undefined} className="rounded-xl px-3.5 py-2 text-sm font-medium text-white/70 transition-colors hover:text-white aria-[current=page]:bg-white/[0.12] aria-[current=page]:text-white">{label}</Link>)}
          </nav>
          <span className="flex-1 lg:hidden" />
          <ButtonLink look="glass" size="sm" href="/app">Back to app</ButtonLink>
          <span className="flex [&_button]:text-white/70 [&_button:hover]:bg-white/10 [&_button:hover]:text-white"><ThemeButton /><IconButton label="Sign out" icon={LogOut} onClick={() => void leave()} /></span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-16">{children}</main>
      <BottomTabs items={PAGES} isHere={isHere} />
    </div>
  )
}
