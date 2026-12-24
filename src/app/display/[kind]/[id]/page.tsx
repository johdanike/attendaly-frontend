import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { NeedsOrganization } from '@/components/needs-organization'
import { SessionProvider } from '@/components/session'
import { Display } from '@/features/display'
import { isId, type Kind } from '@/lib/check-in'

export const metadata: Metadata = { title: 'Check-in code' }

export default async function Page({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params
  if (!['session', 'event', 'queue'].includes(kind) || !isId(id)) notFound()
  return <SessionProvider><NeedsOrganization><Display kind={kind as Kind} id={id} /></NeedsOrganization></SessionProvider>
}
