import type { Metadata } from 'next'
import { ActivityLog } from '@/features/personal'

export const metadata: Metadata = { title: 'Activity log' }

export default function Page() {
  return <ActivityLog />
}
