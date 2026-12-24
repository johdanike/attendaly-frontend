import type { Metadata } from 'next'
import { SessionProvider } from '@/components/session'
import { Welcome } from '@/features/welcome'

export const metadata: Metadata = { title: 'Your organizations' }

export default function Page() {
  return <SessionProvider><Welcome /></SessionProvider>
}
