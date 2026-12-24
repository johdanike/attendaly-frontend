import jsQR from 'jsqr'
import QRCode from 'qrcode'
import { describe as group, expect, it } from 'vitest'
import { safePath } from '@/lib/access'
import { checkInPath, methodsOf, describe, pathFromCode } from '@/lib/check-in'

const ID = '3f0c1b52-6a0e-4a57-9d0b-0a6f0b7a9f11'
const ORG = 'b1c7a7f0-0b7c-4b7e-8f57-0d8c5d1f2a33'
const HERE = 'https://attendaly.test'

group('safePath', () => {
  it('keeps paths on this site', () => expect(safePath('/c/1?o=2&q=3')).toBe('/c/1?o=2&q=3'))
  it.each(['//evil.test', '/\\evil.test', 'https://evil.test', 'javascript:alert(1)', '/a\nb', '', undefined])('sends %j home instead', (path) => expect(safePath(path)).toBe('/app'))
})

group('codes', () => {
  it('lead back to what was shown', () => {
    const path = checkInPath('queue', ID, ORG, ID)
    expect(path).toBe(`/c/${ID}?o=${ORG}&k=queue&q=${ID}`)
    expect(pathFromCode(HERE + path, HERE)).toBe(path)
  })
  it.each([`https://evil.test/c/${ID}`, `${HERE}/app`, `${HERE}/c/${ID}/x`, `${HERE}/${ID}`, `${HERE}/c/nope`, 'WIFI:S:guest;;'])('ignores %s', (text) => expect(pathFromCode(text, HERE)).toBeNull())
  it('can be read by a camera', () => {
    const text = HERE + checkInPath('session', ID, ORG, ID)
    const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' })
    const scale = 4
    const side = (modules.size + 8) * scale
    const pixels = new Uint8ClampedArray(side * side * 4).fill(255)
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
      const column = Math.floor(x / scale) - 4
      const row = Math.floor(y / scale) - 4
      const inside = row >= 0 && column >= 0 && row < modules.size && column < modules.size
      if (inside && modules.get(row, column)) pixels.fill(0, (y * side + x) * 4, (y * side + x) * 4 + 3)
    }
    expect(jsQR(pixels, side, side)?.data).toBe(text)
  })
  it('are described by what the rule asks for', () => {
    const rule = { id: ID, name: 'Door', requireQr: false, requirePin: false, requireGeofence: true, scanOrType: true, challengeExpirationSeconds: 60 }
    expect(describe(methodsOf(rule))).toBe('Scan or type a code, and be there')
    expect(describe(methodsOf({ ...rule, scanOrType: false }))).toBe('Be there')
    expect(describe(methodsOf(undefined))).toBe('Nothing to prove')
  })
})
