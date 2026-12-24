import type { ReactNode } from 'react'

/** Remounted on every page change, so each page eases in. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="animate-rise space-y-6">{children}</div>
}
