import { Baby, CalendarClock, MapPinCheck, ScanLine, ShieldCheck, Ticket, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { Logo, Rings } from '@/components/brand'
import { ButtonLink } from '@/components/ui'
import { RegisterQr } from '@/features/landing'

const FEATURES: [LucideIcon, string, string][] = [
  [ScanLine, 'Scan or type', 'The code on your screen keeps changing, so a photo sent to a friend soon stops working.'],
  [MapPinCheck, 'Be there', 'Ask people to confirm they are at your place. The location is checked once and not kept.'],
  [CalendarClock, 'Every week, by itself', 'Set up a service or class once. Each week it opens and closes on time.'],
  [Ticket, 'Queues without the line', 'People take a number, sit down, and see when it is their turn.'],
  [Baby, 'Children leave safely', 'Families get a pickup code, and children go home only with whoever knows it.'],
  [ShieldCheck, 'Visitors stay in charge', 'They check in without an account, and can delete their details whenever they like.'],
]

export default function Home() {
  return (
    <div className="min-h-dvh bg-white dark:bg-zinc-950">
      <section className="relative overflow-hidden bg-brand-800 text-white">
        <Rings className="-top-[21rem] -right-[28rem] size-[56rem] lg:-top-24 lg:-right-40" />
        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5"><Logo light /><ButtonLink look="glass" href="/login">Sign in</ButtonLink></header>
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-14 pb-20 sm:pt-20 sm:pb-28 lg:grid-cols-[1.4fr_1fr]">
          <div className="animate-rise">
            <h1 className="text-[44px] leading-[1.04] font-bold tracking-tight text-balance sm:text-6xl">Know who was really there.</h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/75">Attendance, queues and events for churches, schools, offices and anyone else who gathers people. Put a code on a screen. They do the rest.</p>
            <div className="mt-9 flex flex-wrap gap-3"><ButtonLink look="light" size="lg" href="/register">Create an account</ButtonLink><ButtonLink look="glass" size="lg" href="#how">How it works</ButtonLink></div>
          </div>
          <div className="mx-auto hidden w-64 text-center lg:block"><RegisterQr className="size-64 overflow-hidden rounded-3xl" /><p className="mt-4 text-sm text-white/75">Scan this to sign up on your phone. Checking in feels the same.</p></div>
        </div>
      </section>
      <section id="how" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="max-w-xl text-3xl font-semibold tracking-tight text-balance">From the door to the numbers, in one place</h2>
        <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([Icon, title, text]) => <div key={title}><Icon className="size-6 text-brand-600 dark:text-brand-300" /><h3 className="mt-4 text-lg font-semibold">{title}</h3><p className="mt-1.5 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">{text}</p></div>)}
        </div>
      </section>
      <footer className="border-t border-zinc-200 dark:border-zinc-800"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-zinc-500"><Logo /><nav className="flex flex-wrap gap-x-6 gap-y-3"><Link className="hover:underline" href="/visits">Checked in as a visitor? Delete your details</Link><Link className="hover:underline" href="/login">Sign in</Link></nav></div></footer>
    </div>
  )
}
