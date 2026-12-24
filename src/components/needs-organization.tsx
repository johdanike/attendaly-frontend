'use client'

import { useRouter } from 'next/navigation'
import { Fragment, useEffect, type ReactNode } from 'react'
import { useSession } from './session'
import { Loading } from './ui'

/** Sends newcomers to join or create one. Switching organization starts every screen afresh. */
export function NeedsOrganization({ children }: { children: ReactNode }) {
  const { organization } = useSession()
  const router = useRouter()
  useEffect(() => { if (!organization) router.replace('/welcome') }, [organization, router])
  return organization ? <Fragment key={organization.id}>{children}</Fragment> : <div className="grid min-h-dvh place-items-center"><Loading /></div>
}
