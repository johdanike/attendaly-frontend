'use client'

import type { ComponentProps } from 'react'
import type { Location, Policy } from '@/lib/types'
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

export function PlacePicker({ label = 'Place', ...props }: Props) {
  const places = useAll<Location>('/locations')
  return (
    <Select key={places.data ? 'ready' : 'loading'} label={label} name="locationId" {...props}>
      <option value="">No particular place</option>
      {places.data?.filter((p) => p.status === 'ACTIVE').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </Select>
  )
}
