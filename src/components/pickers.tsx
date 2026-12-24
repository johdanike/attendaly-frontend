'use client'

import type { ComponentProps } from 'react'
import type { Location, Policy } from '@/lib/types'
import { Combobox } from './combobox'
import { useAll } from './session'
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

/** Type to find a saved place. */
export function PlacePicker({ defaultValue, required }: { defaultValue?: string; required?: boolean }) {
  const places = useAll<Location>('/locations')
  const options = places.data?.filter((p) => p.status === 'ACTIVE' || p.id === defaultValue).map((p) => ({ value: p.id, label: p.name })) ?? []
  return (
    <Combobox key={places.data ? 'ready' : 'loading'} label="Place" name="locationId" options={options} defaultValue={defaultValue} required={required}
      placeholder={options.length ? 'Start typing its name' : undefined} hint={places.data && !options.length ? 'You have no places yet. Add one under Places.' : undefined} />
  )
}
