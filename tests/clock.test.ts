import { beforeEach, expect, it, vi } from 'vitest'

let clock: typeof import('@/lib/clock')
beforeEach(async () => { vi.resetModules(); clock = await import('@/lib/clock') })
const ahead = () => Math.round((clock.rightNow() - Date.now()) / 1000)

it('corrects a device whose clock is wrong, in either direction', () => {
  clock.learnTime(new Date(Date.now() + 600_000).toUTCString())
  expect(ahead()).toBeGreaterThan(597)
  clock.learnTime(new Date(Date.now() - 600_000).toUTCString())
  expect(ahead()).toBeLessThan(-597)
})

it('leaves a right clock alone, and ignores answers without a date', () => {
  clock.learnTime(new Date().toUTCString())
  clock.learnTime(null)
  clock.learnTime('nonsense')
  expect(ahead()).toBe(0)
})
