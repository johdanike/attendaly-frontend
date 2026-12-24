import type { Metadata } from 'next'
import { PlatformUsers } from '@/features/platform'

export const metadata: Metadata = { title: 'All people' }

export default function Page() {
  return <PlatformUsers />
}
