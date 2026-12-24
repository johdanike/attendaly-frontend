import type { Metadata } from 'next'
import { Visitors } from '@/features/personal'

export const metadata: Metadata = { title: 'Visitors' }

export default function Page() {
  return <Visitors />
}
