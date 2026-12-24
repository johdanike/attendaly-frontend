import type { ReactNode } from 'react'
import { ManagersOnly } from '@/components/managers-only'

export default function ManagersLayout({ children }: { children: ReactNode }) {
  return <ManagersOnly>{children}</ManagersOnly>
}
