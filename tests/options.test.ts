import { expect, it } from 'vitest'
import { matching, onlyMatch } from '@/lib/options'

const places = ['Main hall', 'Hall B', 'Ìbàdàn branch', 'Main hall annex'].map((label) => ({ value: label, label }))
const names = (text: string) => matching(places, text).map((o) => o.label)

it('finds places by any part, with or without accents', () => {
  expect(names('')).toHaveLength(4)
  expect(names('hall')).toEqual(['Hall B', 'Main hall', 'Main hall annex'])
  expect(names('ANNEX main')).toEqual(['Main hall annex'])
  expect(names('ibadan')).toEqual(['Ìbàdàn branch'])
  expect(names('gate')).toEqual([])
})

it('fills in only what cannot mean something else', () => {
  expect(onlyMatch(places, 'iba')?.label).toBe('Ìbàdàn branch')
  expect(onlyMatch(places, 'main hall')?.label).toBe('Main hall')
  expect(onlyMatch(places, 'hall')).toBeUndefined()
  expect(onlyMatch(places, ' ')).toBeUndefined()
})
