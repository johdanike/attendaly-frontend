import type { Metadata } from 'next'
import { JoinByLink } from '@/features/join'

export const metadata: Metadata = { title: 'Join' }

export default function Page() {
  return <JoinByLink />
}
