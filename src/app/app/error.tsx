'use client'

import { Button } from '@/components/ui'

/** Keeps a problem on one page to that page: the menu stays, so people can carry on elsewhere. */
export default function PageError({ reset }: { reset: () => void }) {
  return <div className="grid justify-items-center gap-4 p-10 text-center"><h1 className="text-2xl font-semibold">This page ran into a problem</h1><p className="max-w-sm text-sm text-zinc-500">Nothing you saved is lost. Please try again.</p><Button onClick={reset}>Try again</Button></div>
}
