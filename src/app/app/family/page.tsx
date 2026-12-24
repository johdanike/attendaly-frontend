import type { Metadata } from 'next'
import { Family } from '@/features/personal'

export const metadata: Metadata = { title: 'My children' }

export default function Page() {
  return <Family />
}
