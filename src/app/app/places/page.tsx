import type { Metadata } from 'next'
import { Places } from '@/features/setup'

export const metadata: Metadata = { title: 'Places' }

export default function Page() {
  return <Places />
}
