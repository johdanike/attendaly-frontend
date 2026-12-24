// Draws the home screen icons from the logo's own measurements. Run it again if the logo changes: node scripts/icons.mjs
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const GROUND = [15, 86, 96], WHITE = [255, 255, 255], SIGNAL = [255, 181, 71]
const arc = (r, half) => { const cy = 39 - Math.sqrt(r * r - half * half); return (x, y) => {
  const d = Math.hypot(x - 32, y - cy)
  return d && cy + ((y - cy) / d) * r <= 39 ? Math.abs(d - r) - 2.5 : Math.hypot(Math.abs(x - 32) - half, y - 39) - 2.5
} }
const SHAPES = [[arc(20, 19), WHITE, 1], [arc(10.5, 9.5), WHITE, 0.7], [(x, y) => Math.hypot(x - 32, y - 47) - 5, SIGNAL, 1]]

function draw(size) {
  const rows = Buffer.alloc(size * (size * 3 + 1))
  const unit = 64 / size
  for (let py = 0, at = 0; py < size; py++) {
    at++
    for (let px = 0; px < size; px++) {
      let color = GROUND
      for (const [distance, paint, alpha] of SHAPES) {
        const cover = Math.min(1, Math.max(0, 0.5 - distance((px + 0.5) * unit, (py + 0.5) * unit) / unit)) * alpha
        color = color.map((c, i) => c + (paint[i] - c) * cover)
      }
      for (const c of color) rows[at++] = Math.round(c)
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), length = Buffer.alloc(4), check = Buffer.alloc(4)
    length.writeUInt32BE(data.length); check.writeUInt32BE(crc32(body))
    return Buffer.concat([length, body, check])
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}
for (const size of [192, 512]) writeFileSync(new URL(`../public/icons/icon-${size}.png`, import.meta.url), draw(size))
