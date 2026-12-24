'use client'

import { Button } from '@/components/ui'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center"><h1 className="text-2xl font-semibold">Something went wrong</h1><p className="max-w-sm text-sm text-zinc-500">Nothing you saved is lost. Please try again.</p><Button onClick={reset}>Try again</Button></main>
}
