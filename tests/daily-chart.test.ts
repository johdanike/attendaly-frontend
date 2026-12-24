import { describe, expect, it } from 'vitest'
import { everyDay } from '@/components/daily-chart'

describe('everyDay', () => {
  it('fills the days nobody checked in, across a month end', () => {
    expect(everyDay('2026-02-27', '2026-03-02', [{ day: '2026-03-01', total: 4 }])).toEqual([
      { day: '2026-02-27', total: 0 }, { day: '2026-02-28', total: 0 }, { day: '2026-03-01', total: 4 }, { day: '2026-03-02', total: 0 },
    ])
  })
})
