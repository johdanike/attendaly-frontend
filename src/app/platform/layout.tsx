import type { ReactNode } from 'react'
import { PlatformShell } from '@/components/platform-shell'
import { SessionProvider } from '@/components/session'

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return <SessionProvider><PlatformShell>{children}</PlatformShell></SessionProvider>
}
