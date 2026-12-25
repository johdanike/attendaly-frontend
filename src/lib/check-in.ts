import type { CheckInMethods, Location, Policy } from './types'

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

/** A usual way to check in that can be picked before anyone has made a rule for it. */
export interface ReadyRule { key: string; label: string; body: Omit<Policy, 'id'> }

const USUAL = [
  { scanOrType: true, requireQr: false, requirePin: false },
  { scanOrType: false, requireQr: true, requirePin: false },
  { scanOrType: false, requireQr: false, requirePin: true },
  { scanOrType: false, requireQr: true, requirePin: true },
]

/** The usual ways, and the first of them at each place that has a point on the map. Leaves out what already has a rule. */
export function readyRules(rules: Policy[], places: Location[]): ReadyRule[] {
  const near = places.filter((p) => p.status === 'ACTIVE' && p.latitude !== undefined)
  const wanted = [...USUAL.map((codes) => ({ codes, place: undefined })), ...near.map((place) => ({ codes: USUAL[0]!, place }))]
  return wanted
    .filter(({ codes, place }) => !rules.some((r) => r.scanOrType === codes.scanOrType && r.requireQr === codes.requireQr && r.requirePin === codes.requirePin
      && r.requireGeofence === !!place && (!place || r.locationId === place.id)))
    .map(({ codes, place }) => {
      const code = describe(methodsOf({ ...codes, requireGeofence: false } as Policy))
      const label = place ? `${code}, and be at ${place.name}` : code
      return {
        key: `new:${USUAL.indexOf(codes)}:${place?.id ?? ''}`, label,
        body: { ...codes, name: label.slice(0, 200), requireGeofence: !!place, locationId: place?.id, challengeExpirationSeconds: 60 },
      }
    })
}
