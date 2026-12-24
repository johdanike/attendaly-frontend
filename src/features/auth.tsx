'use client'

import { useQueryClient } from '@tanstack/react-query'
import { MailCheck } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Logo, Rings } from '@/components/brand'
import { useToast } from '@/components/providers'
import { useSend } from '@/components/session'
import { ThemeButton } from '@/components/shell'
import { Button, ButtonLink, fields, Input } from '@/components/ui'
import { ApiError, signIn } from '@/lib/api'
import { safePath } from '@/lib/access'
import type { User } from '@/lib/types'

/** Kept in this tab only, so an address never ends up in a link or a server log. */
const EMAIL = 'attendaly.email'

export function AuthFrame({ title, hint, children, footer }: { title: string; hint?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-[1.05fr_1fr] dark:bg-zinc-950">
      <aside className="relative hidden overflow-hidden bg-brand-800 p-10 text-white lg:flex lg:flex-col">
        <Rings alive className="-right-64 -bottom-64 size-[52rem]" />
        <Link href="/" className="relative self-start"><Logo light /></Link>
        <div className="relative mt-auto mb-auto max-w-md">
          <p className="font-display text-[42px] leading-[1.08] font-bold tracking-tight text-balance">Know who was really there.</p>
          <p className="mt-5 text-base leading-relaxed text-white/75">People scan a code as they arrive. You see who is here.</p>
        </div>
      </aside>
      {/* On a phone the title sits on the brand's colour and the form on a sheet below it; on a wide screen the panel beside does that job */}
      <main className="relative flex flex-col bg-brand-800 lg:justify-center lg:bg-transparent lg:px-10 lg:py-20">
        <header className="relative overflow-hidden px-5 pt-5 pb-16 text-white sm:px-10 lg:static lg:mx-auto lg:w-full lg:max-w-[400px] lg:overflow-visible lg:p-0 lg:text-inherit">
          <Rings alive="ripple" className="-top-48 -right-56 size-[34rem] lg:hidden" />
          <div className="relative flex items-center justify-between lg:absolute lg:top-6 lg:right-10"><Link href="/" className="lg:hidden"><Logo light /></Link><ThemeButton className="max-lg:text-white/80! max-lg:hover:bg-white/10!" /></div>
          <div className="relative mx-auto mt-12 max-w-[400px] animate-rise lg:mt-0">
            <h1 className="text-[32px] leading-tight font-semibold tracking-tight lg:text-[26px]">{title}</h1>
            {hint && <p className="mt-2 text-[15px] text-white/75 lg:mt-1.5 lg:text-sm lg:text-zinc-500 lg:dark:text-zinc-400">{hint}</p>}
          </div>
        </header>
        <div className="relative -mt-8 flex-1 rounded-t-[2rem] bg-white px-5 pt-8 pb-10 sm:px-10 lg:mx-auto lg:mt-0 lg:w-full lg:max-w-[400px] lg:flex-none lg:rounded-none lg:bg-transparent lg:px-0 lg:pt-7 lg:pb-0 dark:bg-zinc-950 lg:dark:bg-transparent">
          <div className="mx-auto max-w-[400px] animate-rise">
            {children}
            {footer && <div className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">{footer}</div>}
          </div>
        </div>
      </main>
    </div>
  )
}
const A = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="font-medium text-brand-700 hover:underline dark:text-brand-300">{children}</Link>

export function Login({ next }: { next?: string }) {
  const router = useRouter()
  const queries = useQueryClient()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { email = '' } = fields(event.currentTarget)
    const password = String(new FormData(event.currentTarget).get('password'))
    setBusy(true)
    try {
      await signIn(email, password)
      sessionStorage.removeItem(EMAIL)
      queries.clear() // nothing fetched while signed out, or as someone else, may linger
      router.replace(safePath(next))
    } catch (e) {
      setBusy(false)
      if (e instanceof ApiError && e.code === 'EMAIL_NOT_VERIFIED') {
        sessionStorage.setItem(EMAIL, email)
        router.push('/verify-email')
      }
      toast(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.', true)
    }
  }
  const after = next ? `?next=${encodeURIComponent(next)}` : ''
  return (
    <AuthFrame title="Welcome back" hint="Good to see you again." footer={<>New here? <A href={`/register${after}`}>Create an account</A></>}>
      <form method="post" onSubmit={(e) => void submit(e)} className="space-y-4">
        <Input label="Email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <Input label="Password" name="password" type="password" autoComplete="current-password" required maxLength={200} />
        <p className="text-right text-[13px]"><A href="/forgot-password">Forgot your password?</A></p>
        <Button type="submit" size="lg" busy={busy} className="w-full">Sign in</Button>
      </form>
    </AuthFrame>
  )
}

export function Register({ next }: { next?: string }) {
  const router = useRouter()
  const { send, busy } = useSend()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const { email = '', firstName, lastName } = fields(form)
    const password = String(new FormData(form).get('password'))
    const outcome = await send<User>('POST', '/auth/register', { email, password, firstName, lastName })
    if (!outcome.ok) return
    sessionStorage.setItem(EMAIL, email)
    router.push(`/verify-email${next ? `?next=${encodeURIComponent(next)}` : ''}`)
  }
  return (
    <AuthFrame title="Create your account" hint="One account, everywhere you show up." footer={<>Already have one? <A href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}>Sign in</A></>}>
      <form method="post" onSubmit={(e) => void submit(e)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" name="firstName" autoComplete="given-name" required maxLength={100} />
          <Input label="Last name" name="lastName" autoComplete="family-name" required maxLength={100} />
        </div>
        <Input label="Email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <Input label="Password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} hint="At least 8 characters." />
        <Button type="submit" size="lg" busy={busy} className="w-full">Create account</Button>
      </form>
    </AuthFrame>
  )
}

function useStoredEmail() {
  const [email, setEmail] = useState('')
  useEffect(() => setEmail(sessionStorage.getItem(EMAIL) ?? ''), [])
  return [email, setEmail] as const
}

export function VerifyEmail({ next }: { next?: string }) {
  const router = useRouter()
  const { send, busy } = useSend()
  const [email, setEmail] = useStoredEmail()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { code } = fields(event.currentTarget)
    if ((await send('POST', '/auth/verify-email', { email, code })).ok) router.push(`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`)
  }
  return (
    <AuthFrame title="Check your email" hint="Enter the six-digit code we sent. It works for 15 minutes." footer={<A href="/login">Back to sign in</A>}>
      <form method="post" onSubmit={(e) => void submit(e)} className="space-y-4">
        <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} className="text-center font-display text-xl tracking-[0.4em] sm:text-xl" />
        <Button type="submit" size="lg" busy={busy} className="w-full">Verify email</Button>
        <Button look="ghost" disabled={!email || busy} className="w-full" onClick={() => void send('POST', '/auth/resend-verification', { email })}>Send another code</Button>
      </form>
    </AuthFrame>
  )
}

export function ForgotPassword() {
  const { send, busy } = useSend()
  const [sent, setSent] = useState(false)
  if (sent) {
    return (
      <AuthFrame title="Check your email" footer={<A href="/login">Back to sign in</A>}>
        <p className="flex gap-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300"><MailCheck className="size-5 shrink-0 text-brand-600" />If that address has an account, a link to choose a new password is on its way.</p>
      </AuthFrame>
    )
  }
  return (
    <AuthFrame title="Forgot your password?" hint="We will email you a link." footer={<A href="/login">Back to sign in</A>}>
      <form method="post" className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if ((await send('POST', '/auth/forgot-password', fields(e.currentTarget), { quiet: true })).ok) setSent(true) }}>
        <Input label="Email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <Button type="submit" size="lg" busy={busy} className="w-full">Send the link</Button>
      </form>
    </AuthFrame>
  )
}

export function ResetPassword() {
  const router = useRouter()
  const { send, busy } = useSend()
  const [token, setToken] = useState<string | null>()
  useEffect(() => {
    const found = new URLSearchParams(location.hash.slice(1)).get('token')
    // The part after # never reaches a server. Clear it so it does not stay in the history either
    setToken((current) => current ?? found)
    if (location.hash) history.replaceState(null, '', location.pathname)
  }, [])
  if (token === null) {
    return <AuthFrame title="This link does not work" hint="It may be incomplete or already used."><ButtonLink href="/forgot-password" size="lg" className="w-full">Get a new link</ButtonLink></AuthFrame>
  }
  return (
    <AuthFrame title="Choose a new password" hint="You will be signed out everywhere else.">
      <form method="post" className="space-y-4" onSubmit={async (e) => {
        e.preventDefault()
        const newPassword = String(new FormData(e.currentTarget).get('password'))
        if ((await send('POST', '/auth/reset-password', { token, newPassword })).ok) router.push('/login')
      }}>
        <Input label="New password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} hint="At least 8 characters." />
        <Button type="submit" size="lg" busy={busy} disabled={!token} className="w-full">Save password</Button>
      </form>
    </AuthFrame>
  )
}
