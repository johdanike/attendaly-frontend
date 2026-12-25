'use client'

import { useEffect, useRef, useState } from 'react'
import { describe, methodsOf, readyRules } from '@/lib/check-in'
import { locate } from '@/lib/locate'
import { USUAL_RADIUS, type Location, type Policy } from '@/lib/types'
import { Combobox } from './combobox'
import { useToast } from './providers'
import { useAll, useOrganization, useSend } from './session'
import { Select } from './ui'

/**
 * The organization's own rules, and the usual ones it has not made yet. Picking a usual one saves it as a rule, so it can be
 * reused and shows up under Check-in rules.
 */
export function RulePicker({ label = 'How people prove they are there', defaultValue = '', onValue }: { label?: string; defaultValue?: string; onValue?: (id: string) => void }) {
  const { can } = useOrganization()
  const rules = useAll<Policy>('/presence/policies')
  const places = useAll<Location>('/locations')
  const { send } = useSend()
  const [value, setValue] = useState(defaultValue)
  const [saving, setSaving] = useState(false)
  const select = useRef<HTMLSelectElement>(null)
  const ready = can('PRESENCE_MANAGE') && rules.data && places.data ? readyRules(rules.data, places.data) : []
  // Without this, sending the form too early would quietly ask people for no proof at all
  useEffect(() => select.current?.setCustomValidity(saving ? 'One moment, this is still being saved.' : ''), [saving])

  async function choose(next: string) {
    if (saving) return
    const usual = ready.find((r) => r.key === next)
    if (!usual) { setValue(next); onValue?.(next); return }
    setSaving(true)
    const saved = await send<Policy>('POST', '/presence/policies', usual.body, { quiet: true })
    if (saved.ok) { setValue(saved.data.id); onValue?.(saved.data.id) }
    setSaving(false)
  }
  const nameOf = (r: Policy) => {
    const how = methodsOf(r)
    const saysSo = r.name.startsWith(describe({ ...how, location: false }))
    return saysSo ? r.name : `${r.name} (${describe(how).toLowerCase()})`
  }
  return (
    <Select ref={select} label={label} name="presencePolicyId" value={value} onChange={(e) => void choose(e.target.value)}
      hint={saving ? 'Saving…' : ready.length ? 'For more choices, such as how close people must be, see Check-in rules.' : rules.data?.length === 0 ? 'There are no check-in rules yet. Ask an owner or admin to add one.' : undefined}>
      <option value="">No proof needed</option>
      {rules.data?.map((r) => <option key={r.id} value={r.id}>{nameOf(r)}</option>)}
      {ready.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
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
