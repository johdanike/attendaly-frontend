import type { Metadata } from 'next'
import { Scan } from '@/features/scan'

export const metadata: Metadata = { title: 'Scan a code' }

export default function Page() {
  return <Scan />
}
