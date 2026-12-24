import { describe, expect, it } from 'vitest'
import { monthsBetween, periodAround, step, today } from '@/lib/period'

describe('periods', () => {
  it('cover exactly the day, month, quarter or year', () => {
    expect(periodAround('day', '2026-12-24')).toMatchObject({ from: '2026-12-24', to: '2026-12-24' })
    expect(periodAround('month', '2028-02-10')).toEqual({ from: '2028-02-01', to: '2028-02-29', label: 'February 2028' })
    expect(periodAround('quarter', '2026-12-24')).toEqual({ from: '2026-10-01', to: '2026-12-31', label: 'Q4 2026' })
    expect(periodAround('year', '2026-06-01')).toEqual({ from: '2026-01-01', to: '2026-12-31', label: '2026' })
  })
  it('step without skipping short months', () => {
    expect(periodAround('month', step('month', '2026-03-31', -1)).label).toBe('February 2026')
    expect(periodAround('month', step('month', '2026-01-31', 1)).label).toBe('February 2026')
    expect(periodAround('quarter', step('quarter', '2026-01-05', -1)).label).toBe('Q4 2025')
    expect(step('day', '2026-01-01', -1)).toBe('2025-12-31')
  })
  it('list quiet months too', () => {
    expect(monthsBetween('2026-11-20', '2027-01-05')).toEqual(['2026-11-01', '2026-12-01', '2027-01-01'])
  })
  it("use the viewer's own date", () => {
    expect(today(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01')
  })
})
