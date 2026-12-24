import type { Metadata } from 'next'
import { SessionDetail } from '@/features/sessions'

export const metadata: Metadata = { title: 'Session' }

export default function Page() {
  return <SessionDetail />
}
