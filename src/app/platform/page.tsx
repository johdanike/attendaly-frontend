import type { Metadata } from 'next'
import { PlatformNumbers } from '@/features/platform'

export const metadata: Metadata = { title: 'Numbers' }

export default function Page() {
  return <PlatformNumbers />
}
