'use client'

import { useSyncExternalStore } from 'react'
import { Qr } from '@/components/qr'

const never = () => () => {}

/** A working code: it opens the sign-up page of whatever address this site runs on. */
export function RegisterQr({ className }: { className?: string }) {
  const origin = useSyncExternalStore(never, () => location.origin, () => null)
  return origin ? <Qr text={`${origin}/register`} label="Scan to create an account" className={className} /> : <div className={className} />
}
