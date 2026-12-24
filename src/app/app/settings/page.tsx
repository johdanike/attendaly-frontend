import type { Metadata } from 'next'
import { SettingsPage } from '@/features/personal'

export const metadata: Metadata = { title: 'Settings' }

export default function Page() {
  return <SettingsPage />
}
