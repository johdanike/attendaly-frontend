import type { Metadata } from 'next'
import { MyHistory } from '@/features/personal'

export const metadata: Metadata = { title: 'My attendance' }

export default function Page() {
  return <MyHistory />
}
