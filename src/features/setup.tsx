'use client'

import { Archive, LocateFixed, MapPin, Pencil, Plus, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { PlacePicker } from '@/components/pickers'
import { useToast } from '@/components/providers'
import { useAll, useGet, useSend } from '@/components/session'
import { Badge, Button, Card, Check, Confirm, Dialog, DialogActions, Empty, fields, IconButton, Input, Loaded, PageTitle, Pager, Rows, Select } from '@/components/ui'
import type { Page } from '@/lib/api'
import { describe, methodsOf } from '@/lib/check-in'
import { locate } from '@/lib/locate'
import { USUAL_RADIUS, type Location, type Policy } from '@/lib/types'

export function Places() {
  const [page, setPage] = useState(0)
  const places = useGet<Page<Location>>(`/locations?size=50&page=${page}`)
  const [editing, setEditing] = useState<Location | 'new' | null>(null)
  const [archiving, setArchiving] = useState<Location | null>(null)
  const { send, busy } = useSend()
  return (
    <>
      <PageTitle title="Places" hint="Where things happen, and where people must be if a rule asks for it."><Button onClick={() => setEditing('new')}><Plus className="size-4" />New place</Button></PageTitle>
      <Card>
        <Loaded query={places}>{({ items, hasNext }) => items.length || page ? <><Rows>{items.map((p) => (
          <li key={p.id} className="flex items-center gap-3 px-5 py-4">
            <MapPin className="size-5 shrink-0 text-brand-600 dark:text-brand-300" />
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{p.name}</p><p className="text-[13px] text-zinc-500">{p.latitude === undefined || p.longitude === undefined ? 'Just a name. Add its point to check that people are nearby.' : <>Within {p.radiusMeters?.toLocaleString()} m of <a className="hover:underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=17/${p.latitude}/${p.longitude}`}>{p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}</a></>}</p></div>
            {p.status === 'ARCHIVED' ? <Badge>Archived</Badge> : <><IconButton label={`Edit ${p.name}`} icon={Pencil} onClick={() => setEditing(p)} /><IconButton label={`Archive ${p.name}`} icon={Archive} onClick={() => setArchiving(p)} /></>}
          </li>
        ))}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></> : <Empty icon={MapPin} title="No places yet" action={<Button onClick={() => setEditing('new')}>Add a place</Button>}>Only needed if people must be nearby to check in.</Empty>}</Loaded>
      </Card>
      {editing && <PlaceEditor place={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
      {archiving && <Confirm title={`Archive ${archiving.name}?`} action="Archive" busy={busy} onClose={() => setArchiving(null)} onConfirm={async () => { if ((await send('DELETE', `/locations/${archiving.id}`)).ok) setArchiving(null) }}>It can no longer be chosen for anything new.</Confirm>}
    </>
  )
}

function PlaceEditor({ place, onClose }: { place?: Location; onClose: () => void }) {
  const { send, busy } = useSend()
  const toast = useToast()
  const [at, setAt] = useState({ latitude: String(place?.latitude ?? ''), longitude: String(place?.longitude ?? '') })
  const hasPoint = place?.latitude !== undefined || at.latitude !== '' || at.longitude !== ''
  const [locating, setLocating] = useState(false)
  return (
    <Dialog title={place ? 'Edit place' : 'New place'} onClose={onClose}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault()
        const f = fields(e.currentTarget)
        const body = { name: f.name, ...(hasPoint && { latitude: Number(at.latitude), longitude: Number(at.longitude), radiusMeters: Number(f.radiusMeters) }) }
        const r = place ? await send('PUT', `/locations/${place.id}`, body) : await send('POST', '/locations', body)
        if (r.ok) onClose()
      }}>
        <Input label="Name" name="name" required maxLength={200} defaultValue={place?.name} autoFocus />
        <Button look="outline" busy={locating} className="w-full" onClick={async () => {
          setLocating(true)
          try { const here = await locate(); setAt({ latitude: here.latitude.toFixed(6), longitude: here.longitude.toFixed(6) }) } catch (e) { toast((e as Error).message, true) } finally { setLocating(false) }
        }}><LocateFixed className="size-4" />I am there now, use my location</Button>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Latitude" type="number" step="any" min={-90} max={90} required={hasPoint} value={at.latitude} onChange={(e) => setAt({ ...at, latitude: e.target.value })} />
          <Input label="Longitude" type="number" step="any" min={-180} max={180} required={hasPoint} value={at.longitude} onChange={(e) => setAt({ ...at, longitude: e.target.value })} />
        </div>
        {!hasPoint && <p className="text-[13px] text-zinc-500 dark:text-zinc-400">The point is only needed to check that people are nearby.</p>}
        {hasPoint && <Input label="How close people must be (metres)" name="radiusMeters" type="number" min={5} max={50000} required defaultValue={place?.radiusMeters ?? USUAL_RADIUS} hint="Indoors, location can be off by 20 to 50 metres. Leave some room." />}
        <DialogActions onClose={onClose} busy={busy}>Save</DialogActions>
      </form>
    </Dialog>
  )
}

export function Rules() {
  const [page, setPage] = useState(0)
  const rules = useGet<Page<Policy>>(`/presence/policies?size=50&page=${page}`)
  const places = useAll<Location>('/locations')
  const [creating, setCreating] = useState(false)
  return (
    <>
      <PageTitle title="Check-in rules" hint="How people prove they are there. Reuse a rule anywhere."><Button onClick={() => setCreating(true)}><Plus className="size-4" />New rule</Button></PageTitle>
      <Card>
        <Loaded query={rules}>{({ items, hasNext }) => items.length || page ? <><Rows>{items.map((r) => (
          <li key={r.id} className="flex items-center gap-3 px-5 py-4">
            <ShieldCheck className="size-5 shrink-0 text-brand-600 dark:text-brand-300" />
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{r.name}</p><p className="text-[13px] text-zinc-500 dark:text-zinc-400">{describe(methodsOf(r))}{r.requireGeofence && ` (${places.data?.find((p) => p.id === r.locationId)?.name ?? 'your place'})`}. Codes change every {r.challengeExpirationSeconds} seconds.</p></div>
          </li>
        ))}</Rows><Pager page={page} hasNext={hasNext} onPage={setPage} /></> : <Empty icon={ShieldCheck} title="No rules yet" action={<Button onClick={() => setCreating(true)}>Add a rule</Button>}>Not sure? Scan or type suits most places.</Empty>}</Loaded>
      </Card>
      {creating && <NewRule onClose={() => setCreating(false)} />}
    </>
  )
}

function NewRule({ onClose }: { onClose: () => void }) {
  const { send, busy } = useSend()
  const [near, setNear] = useState(false)
  return (
    <Dialog title="New check-in rule" onClose={onClose}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault()
        const f = fields(e.currentTarget)
        const r = await send('POST', '/presence/policies', {
          name: f.name, scanOrType: f.code === 'either', requireQr: f.code === 'scan' || f.code === 'both', requirePin: f.code === 'type' || f.code === 'both',
          requireGeofence: near, locationId: near ? f.locationId : undefined, geofenceRadiusMeters: near && f.radius ? Number(f.radius) : undefined, challengeExpirationSeconds: Number(f.seconds),
        })
        if (r.ok) onClose()
      }}>
        <Input label="Name" name="name" required maxLength={200} autoFocus />
        <Select label="Code on the screen" name="code" defaultValue="either">
          <option value="either">Scan or type it, whichever suits them</option><option value="scan">Scan it</option><option value="type">Type it</option><option value="both">Scan one and type another</option>{near && <option value="none">No code</option>}
        </Select>
        <Check checked={near} onChange={(e) => setNear(e.target.checked)} label="They must also be nearby" hint="Their location is checked once and not kept." />
        {near && <div className="grid gap-4 sm:grid-cols-2"><PlacePicker required nearby /><Input label="Within (metres)" name="radius" type="number" min={5} max={50000} hint="Empty: use the place's own distance." /></div>}
        <Select label="A new code appears every" name="seconds" defaultValue="60" hint="Shorter makes sharing a code harder.">
          <option value="30">30 seconds</option><option value="60">1 minute</option><option value="120">2 minutes</option><option value="300">5 minutes</option><option value="900">15 minutes</option>
        </Select>
        <DialogActions onClose={onClose} busy={busy}>Create rule</DialogActions>
      </form>
    </Dialog>
  )
}
