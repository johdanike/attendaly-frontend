import type { ReactNode } from 'react'
import { SessionProvider } from '@/components/session'
import { NeedsOrganization } from '@/components/needs-organization'
import { Shell } from '@/components/shell'

export default function AppLayout({ children }: { children: ReactNode }) {
  return <SessionProvider><NeedsOrganization><Shell>{children}</Shell></NeedsOrganization></SessionProvider>
}
