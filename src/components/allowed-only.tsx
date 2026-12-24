'use client'

import { Lock } from 'lucide-react'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { mayOpen } from '@/lib/access'
import { useOrganization } from './session'
import { ButtonLink, Card, Empty } from './ui'

/** For people who open a page by its address that their role does not include. The backend refuses them anyway; this says so plainly. */
export function AllowedOnly({ children }: { children: ReactNode }) {
  const { organization } = useOrganization()
  if (mayOpen(organization, usePathname())) return children
  return <Card><Empty icon={Lock} title="Your role does not include this page" action={<ButtonLink look="outline" href="/app">Go to the overview</ButtonLink>}>Ask an owner or admin of {organization.name} if you need it.</Empty></Card>
}
