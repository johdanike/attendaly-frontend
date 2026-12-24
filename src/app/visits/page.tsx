import type { Metadata } from 'next'
import { Visits } from '@/features/visits'

export const metadata: Metadata = { title: 'Your visits' }

export default function Page() {
  return <Visits />
}
