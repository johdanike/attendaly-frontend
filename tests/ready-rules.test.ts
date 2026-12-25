import { describe, expect, it } from 'vitest'
import { readyRules } from '@/lib/check-in'
import type { Location, Policy } from '@/lib/types'

const rule = (over: Partial<Policy>): Policy => ({ id: 'r', name: 'Mine', requireQr: false, requirePin: false, requireGeofence: false, scanOrType: false, challengeExpirationSeconds: 60, ...over })
const place = (over: Partial<Location>) => ({ id: 'p', name: 'Main hall', status: 'ACTIVE', latitude: 6.5, longitude: 3.3, radiusMeters: 100, ...over }) as Location

describe('readyRules', () => {
  it('offers the usual ways before any rule exists', () => {
    expect(readyRules([], []).map((r) => r.label)).toEqual(['Scan or type a code', 'Scan a code', 'Type a code', 'Scan and type a code'])
  })
  it('leaves out what the organization already has', () => {
    expect(readyRules([rule({ requireQr: true })], []).map((r) => r.label)).not.toContain('Scan a code')
  })
  it('offers a location check only at places with a point that are in use', () => {
    const offered = readyRules([], [place({}), place({ id: 'x', name: 'Named only', latitude: undefined }), place({ id: 'y', name: 'Old', status: 'ARCHIVED' })])
    expect(offered.filter((r) => r.body.requireGeofence).map((r) => [r.label, r.body.locationId])).toEqual([['Scan or type a code, and be at Main hall', 'p']])
  })
})
