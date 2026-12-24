import type { Metadata } from 'next'
import { Rules } from '@/features/setup'

export const metadata: Metadata = { title: 'Check-in rules' }

export default function Page() {
  return <Rules />
}
