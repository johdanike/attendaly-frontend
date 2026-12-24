'use client'

import { Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { useOrganization } from './session'
import { ButtonLink, Card, Empty } from './ui'

/** For people who open a manager's page by its address. The backend refuses them anyway; this says so plainly. */
export function ManagersOnly({ children }: { children: ReactNode }) {
  const { isManager, organization } = useOrganization()
  if (isManager) return children
  return <Card><Empty icon={Lock} title="This page is for managers" action={<ButtonLink look="outline" href="/app">Go to the overview</ButtonLink>}>Ask an owner or admin of {organization.name} if you need something here.</Empty></Card>
}
