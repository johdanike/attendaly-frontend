import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CheckIn } from '@/features/check-in'
import { isId, type Kind } from '@/lib/check-in'

export const metadata: Metadata = { title: 'Check in', robots: { index: false } }

type Query = Record<string, string | string[] | undefined>

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Query> }) {
  const { id } = await params
  const query = await searchParams
  if (!isId(id)) notFound()
  const idIn = (name: string) => { const value = query[name]; return typeof value === 'string' && isId(value) ? value : undefined }
  const kind: Kind = query.k === 'event' || query.k === 'queue' ? query.k : 'session'
  return <CheckIn kind={kind} id={id} organizationId={idIn('o')} challengeId={idIn('q')} />
}
