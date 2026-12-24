import type { Metadata } from 'next'
import { Weekly } from '@/features/weekly'

export const metadata: Metadata = { title: 'Weekly sessions' }

export default function Page() {
  return <Weekly />
}
