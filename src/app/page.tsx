import { Baby, CalendarClock, MapPinCheck, ScanLine, ShieldCheck, Ticket, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { Logo, Rings } from '@/components/brand'
import { ButtonLink } from '@/components/ui'
import { RegisterQr } from '@/features/landing'

const FEATURES: [LucideIcon, string, string][] = [
  [ScanLine, 'Scan or type', 'The code keeps changing, so a shared photo soon stops working.'],
  [MapPinCheck, 'Really there', 'Ask for location at check-in. It is checked once and not kept.'],
  [CalendarClock, 'Every week, by itself', 'Set it up once. It opens and closes on time.'],
  [Ticket, 'No standing in line', 'Take a number, sit down, and see when it is your turn.'],
  [Baby, 'Safe pickup', 'Each family gets a code to collect their children.'],
  [ShieldCheck, 'Visitors in control', 'No account needed. They can delete their details any time.'],
]

export default function Home() {
  return (
    <div className="min-h-dvh bg-white dark:bg-zinc-950">
      <section className="relative overflow-hidden bg-brand-800 text-white">
        <div aria-hidden className="absolute -top-40 -right-40 size-[44rem] rounded-full bg-brand-400/25 blur-3xl" />
        <Rings alive className="opacity-60 lg:opacity-100 -top-[21rem] -right-[28rem] size-[56rem] lg:-top-24 lg:-right-40" />
        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5"><Logo light /><ButtonLink look="glass" href="/login">Sign in</ButtonLink></header>
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-14 pb-20 sm:pt-20 sm:pb-28 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <h1 className="animate-rise text-[44px] leading-[1.04] font-bold tracking-tight text-balance sm:text-6xl">Know who was really there.</h1>
            <p className="mt-6 max-w-lg animate-rise text-lg leading-relaxed text-white/80 [animation-delay:100ms]">Put a code on a screen. People scan it as they arrive, and you see who is here. For churches, schools, offices and events.</p>
            <div className="mt-9 flex animate-rise flex-wrap gap-3 [animation-delay:200ms]"><ButtonLink look="honey" size="lg" href="/register">Get started</ButtonLink><ButtonLink look="glass" size="lg" href="#how">How it works</ButtonLink></div>
          </div>
          <div className="mx-auto hidden w-64 animate-rise text-center [animation-delay:300ms] lg:block"><RegisterQr className="size-64 overflow-hidden rounded-3xl" /><p className="mt-4 text-sm text-white/75">Scan to sign up.</p></div>
        </div>
      </section>
      <section id="how" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="max-w-xl text-3xl font-semibold tracking-tight text-balance">Everything at the door, in one place</h2>
        <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([Icon, title, text]) => <div key={title} className="reveal"><Icon className="size-6 text-brand-600 dark:text-brand-300" /><h3 className="mt-4 text-lg font-semibold">{title}</h3><p className="mt-1.5 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">{text}</p></div>)}
        </div>
      </section>
      <footer className="border-t border-zinc-200 dark:border-zinc-800"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-zinc-500"><Logo /><nav className="flex flex-wrap gap-x-6 gap-y-3"><Link className="hover:underline" href="/visits">Checked in as a visitor? Delete your details</Link><Link className="hover:underline" href="/login">Sign in</Link></nav></div></footer>
    </div>
  )
}
