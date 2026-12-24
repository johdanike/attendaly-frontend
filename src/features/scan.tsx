'use client'

import { useRouter } from 'next/navigation'
import { Scanner } from '@/components/scanner'
import { ButtonLink, PageTitle } from '@/components/ui'

export function Scan() {
  const router = useRouter()
  return (
    <>
      <PageTitle title="Scan a code" hint="Point your camera at the code on the screen. Your phone's own camera app works too." />
      <Scanner onCode={(path) => { router.push(path); return true }} />
      <div className="text-center"><ButtonLink look="ghost" href="/app/sessions">Type a code instead</ButtonLink></div>
    </>
  )
}
