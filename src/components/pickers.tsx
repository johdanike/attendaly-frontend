'use client'

import type { ComponentProps } from 'react'
import { locate } from '@/lib/locate'
import { USUAL_RADIUS, type Location, type Policy } from '@/lib/types'
import { Combobox } from './combobox'
import { useToast } from './providers'
import { useAll, useSend } from './session'
import { Select } from './ui'

type Props = Omit<ComponentProps<typeof Select>, 'label' | 'children'> & { label?: string }

export function RulePicker({ label = 'How people prove they are there', hint, ...props }: Props) {
  const rules = useAll<Policy>('/presence/policies')
  return (
    <Select key={rules.data ? 'ready' : 'loading'} label={label} name="presencePolicyId" {...props}
      hint={hint ?? (rules.data?.length === 0 ? 'You have no check-in rules yet. Add one under Check-in rules.' : undefined)}>
      <option value="">No proof needed</option>
      {rules.data?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
    </Select>
  )
}

/**
 * Type to find a saved place, or to add a new one by its name.
 * With `nearby` it must have a point on the map, so a new one is added where the person is standing.
 */
export function PlacePicker({ defaultValue, required, nearby }: { defaultValue?: string; required?: boolean; nearby?: boolean }) {
  const places = useAll<Location>('/locations')
  const { send } = useSend()
  const toast = useToast()
  const active = places.data?.filter((p) => p.status === 'ACTIVE' || p.id === defaultValue) ?? []
  const options = active.filter((p) => !nearby || p.latitude !== undefined).map((p) => ({ value: p.id, label: p.name }))
  async function add(name: string) {
    try {
      const here = nearby ? await locate() : undefined
      const body = { name, latitude: here?.latitude, longitude: here?.longitude, radiusMeters: here && USUAL_RADIUS }
      const same = active.find((p) => p.name.toLowerCase() === name.toLowerCase()) // known by name, but without a point so far
      const saved = await send<Location>(same ? 'PUT' : 'POST', same ? `/locations/${same.id}` : '/locations', body)
      return saved.ok ? saved.data.id : undefined
    } catch (e) {
      toast((e as Error).message, true)
    }
  }
  return (
    <Combobox key={places.data ? 'ready' : 'loading'} label="Place" name="locationId" options={options} defaultValue={defaultValue} required={required}
      placeholder={options.length ? 'Search, or type a new one' : 'Type its name'} hint={nearby ? 'A new place is added where you are now.' : undefined}
      add={{ label: (name) => (nearby ? `Add “${name}” where I am now` : `Add “${name}”`), run: add }} />
  )
}
