import type { Metadata } from 'next'
import { Queues } from '@/features/queues'

export const metadata: Metadata = { title: 'Queues' }

export default function Page() {
  return <Queues />
}
