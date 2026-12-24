import type { Metadata } from 'next'
import { QueueDetail } from '@/features/queues'

export const metadata: Metadata = { title: 'Queue' }

export default function Page() {
  return <QueueDetail />
}
