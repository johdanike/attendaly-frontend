import type { Metadata } from 'next'
import { VerifyEmail } from '@/features/auth'

export const metadata: Metadata = { title: 'Verify your email' }

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams
  return <VerifyEmail next={typeof next === 'string' ? next : undefined} />
}
