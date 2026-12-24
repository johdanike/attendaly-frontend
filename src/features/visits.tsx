'use client'

import { ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Logo } from '@/components/brand'
import { useSend } from '@/components/session'
import { Button, Card, Code, Confirm, Empty, Rows } from '@/components/ui'
import { dateTime } from '@/lib/format'
import { forgetVisit, visits, type Visit } from '@/lib/visits'

export function Visits() {
  const [list, setList] = useState<Visit[]>()
  const [deleting, setDeleting] = useState<Visit | null>(null)
  const { send, busy } = useSend()
  useEffect(() => setList(visits()), [])
  async function erase({ erasureToken }: Visit) {
    const outcome = await send('POST', '/guest/erase', { erasureToken })
    if (!outcome.ok && outcome.error.status !== 404) return // 404: already gone, so there is nothing left to keep here
    forgetVisit(erasureToken)
    setList(visits())
    setDeleting(null)
  }
  return (
    <div className="mx-auto min-h-dvh max-w-xl px-4 py-5">
      <Link href="/"><Logo /></Link>
      <main className="mt-10 animate-rise">
        <h1 className="text-[28px] font-semibold tracking-tight">Your visits</h1>
        <p className="mt-2 mb-6 text-sm text-zinc-500 dark:text-zinc-400">Places you checked in to from this device without an account.</p>
        {list && <Card>{list.length ? <Rows>{list.map((v) => (
          <li key={v.erasureToken} className="flex flex-wrap items-center gap-3 p-5">
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{v.sessionName}</p><p className="text-[13px] text-zinc-500">{v.organizationName}, {dateTime(v.at)}</p></div>
            {v.pickupCode && <Code>{v.pickupCode}</Code>}
            <Button look="outline" size="sm" onClick={() => setDeleting(v)}>Delete my details</Button>
          </li>
        ))}</Rows> : <Empty icon={ShieldCheck} title="No visits on this device">After you check in somewhere, you can delete your details from here.</Empty>}</Card>}
      </main>
      {deleting && <Confirm title="Delete your details?" action="Delete for good" busy={busy} onClose={() => setDeleting(null)} onConfirm={() => void erase(deleting)}>{deleting.organizationName} will no longer have your name or phone from this visit, or the names of children you brought. This cannot be undone.</Confirm>}
    </div>
  )
}
