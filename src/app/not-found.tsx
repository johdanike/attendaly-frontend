import { Logo } from '@/components/brand'
import { ButtonLink } from '@/components/ui'

export default function NotFound() {
  return <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center"><Logo /><h1 className="mt-4 text-2xl font-semibold">This page does not exist</h1><p className="max-w-sm text-sm text-zinc-500">The link may be old or incomplete.</p><ButtonLink href="/app">Go to Attendaly</ButtonLink></main>
}
