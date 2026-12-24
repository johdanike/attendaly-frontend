import type { Metadata } from 'next'
import { PlatformOrganizations } from '@/features/platform'

export const metadata: Metadata = { title: 'All organizations' }

export default function Page() {
  return <PlatformOrganizations />
}
