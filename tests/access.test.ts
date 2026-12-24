import { expect, it } from 'vitest'
import { may, mayGive, mayOpen } from '@/lib/access'
import { mayAssign } from '@/features/roles'
import { roleName } from '@/lib/format'
import type { Organization, Permission, Role } from '@/lib/types'

const as = (role: Role, ...permissions: Permission[]) => ({ role, permissions }) as Organization

it('opens only the pages a role includes', () => {
  const lead = as('MEMBER', 'ATTENDANCE_CHECK_IN', 'QUEUE_MANAGE', 'PRESENCE_DISPLAY')
  expect(may(lead, 'QUEUE_MANAGE')).toBe(true)
  expect(['/app', '/app/queues', '/app/scan', '/app/settings'].every((p) => mayOpen(lead, p))).toBe(true)
  expect(['/app/people', '/app/reports', '/app/weekly/1', '/app/activity'].some((p) => mayOpen(lead, p))).toBe(false)
})

it('offers nobody more than they have', () => {
  const recruiter = as('MEMBER', 'MEMBER_VIEW', 'MEMBER_MANAGE', 'QUEUE_MANAGE', 'PRESENCE_DISPLAY')
  expect(mayGive(recruiter, ['QUEUES', 'PEOPLE'])).toBe(true)
  expect(mayGive(recruiter, ['QUEUES', 'REPORTS'])).toBe(false)
  expect((['OWNER', 'ADMIN', 'USHER', 'MEMBER'] as Role[]).filter((r) => mayAssign(recruiter, r))).toEqual(['MEMBER'])
  expect(mayAssign(as('ADMIN'), 'OWNER')).toBe(false)
})

it('uses the name an organization gave a role', () => {
  expect(roleName({ role: 'MEMBER', roleName: 'Queue lead' })).toBe('Queue lead')
  expect(roleName({ role: 'ADMIN' })).toBe('Admin')
})
