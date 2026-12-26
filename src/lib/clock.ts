/** How far this device's clock is off, so codes are replaced on time on a device that shows the wrong time. */
let off = 0

/** Learns the right time from an answer. Its date has no fractions of a second, so small differences mean nothing. */
export function learnTime(date: string | null, now = Date.now()) {
  const difference = Date.parse(date ?? '') + 500 - now
  if (!Number.isNaN(difference)) off = Math.abs(difference) < 3000 ? 0 : difference
}
export const rightNow = () => Date.now() + off
