import type { ReactNode } from 'react'
import { AllowedOnly } from '@/components/allowed-only'

export default function RestrictedLayout({ children }: { children: ReactNode }) {
  return <AllowedOnly>{children}</AllowedOnly>
}
