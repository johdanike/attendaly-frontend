import type { Metadata } from 'next'
import { PlatformDelivery } from '@/features/platform'

export const metadata: Metadata = { title: 'Delivery' }

export default function Page() {
  return <PlatformDelivery />
}
