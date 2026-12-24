'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Loading } from '@/components/ui'
import { keepJoinCode } from '@/lib/join'

/** Where a scanned join code leads. The person still chooses to join on the next page. */
export function JoinByLink() {
  const router = useRouter()
  useEffect(() => { keepJoinCode(location.hash); router.replace('/welcome') }, [router])
  return <div className="grid min-h-dvh place-items-center"><Loading /></div>
}
