import type { CheckInMethods, Policy } from './types'

export type Kind = 'session' | 'event' | 'queue'
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

/** Where the code on the screen leads. It says where people are, never who they are. */
export function checkInPath(kind: Kind, id: string, organizationId: string, challengeId?: string) {
  const query = new URLSearchParams({ o: organizationId })
  if (kind !== 'session') query.set('k', kind)
  if (challengeId) query.set('q', challengeId)
  return `/c/${id}?${query}`
}

/** The path inside a scanned code, or null when the code is not one of ours. */
export function pathFromCode(text: string, origin: string) {
  try {
    const url = new URL(text)
    return url.origin === origin && UUID.test(url.pathname.replace(/^\/c\//, '')) && url.pathname.startsWith('/c/') ? url.pathname + url.search : null
  } catch {
    return null
  }
}

export const isId = (value: string | undefined): value is string => !!value && UUID.test(value)

export function methodsOf(policy: Policy | undefined): CheckInMethods {
  return {
    scan: !!policy && (policy.requireQr || policy.scanOrType),
    type: !!policy && (policy.requirePin || policy.scanOrType),
    either: !!policy?.scanOrType,
    location: !!policy?.requireGeofence,
  }
}

export function describe({ scan, type, either, location }: CheckInMethods) {
  const code = either ? 'Scan or type a code' : scan && type ? 'Scan and type a code' : scan ? 'Scan a code' : type ? 'Type a code' : ''
  return [code, location && (code ? 'be there' : 'Be there')].filter(Boolean).join(', and ') || 'Nothing to prove'
}
