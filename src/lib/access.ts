import type { Access, Organization, Permission } from './types'

/**
 * What the caller may do here, as the backend worked it out from their role, so the app only offers what will work.
 * The backend still checks every request.
 */
export const may = (organization: Organization, permission: Permission) => organization.permissions.includes(permission)

/** What each page is for. The menu and the pages themselves both go by this. */
export const PAGE_NEEDS: Record<string, Permission> = {
  '/app/scan': 'ATTENDANCE_CHECK_IN', '/app/history': 'ATTENDANCE_CHECK_IN', '/app/family': 'ATTENDANCE_CHECK_IN',
  '/app/weekly': 'ATTENDANCE_MANAGE', '/app/visitors': 'ATTENDANCE_MANAGE', '/app/people': 'MEMBER_MANAGE', '/app/reports': 'REPORT_VIEW',
  '/app/places': 'LOCATION_MANAGE', '/app/rules': 'PRESENCE_MANAGE', '/app/activity': 'AUDIT_VIEW',
}

export const mayOpen = (organization: Organization, path: string) => {
  const page = Object.keys(PAGE_NEEDS).find((p) => path === p || path.startsWith(`${p}/`))
  return !page || may(organization, PAGE_NEEDS[page]!)
}

/** What an organization can tick for a role of its own, with the permissions the backend gives for it. */
export const ACCESS: Record<Access, { label: string; hint: string; needs: Permission[] }> = {
  DOOR: { label: 'Help at the door', hint: 'Show codes, add visitors, child pickup', needs: ['PRESENCE_DISPLAY', 'GUEST_ASSIST'] },
  ATTENDANCE: { label: 'Run attendance', hint: 'Sessions, records and visitors, and the door', needs: ['ATTENDANCE_MANAGE', 'GUEST_ASSIST', 'PRESENCE_DISPLAY', 'MEMBER_VIEW'] },
  QUEUES: { label: 'Run queues', hint: 'Create them and call people', needs: ['QUEUE_MANAGE', 'PRESENCE_DISPLAY'] },
  EVENTS: { label: 'Run events', hint: 'Create, open and close them', needs: ['EVENT_MANAGE', 'PRESENCE_DISPLAY'] },
  REPORTS: { label: 'See reports', hint: 'Numbers and downloads, with names', needs: ['REPORT_VIEW', 'ANALYTICS_VIEW'] },
  PLACES_AND_RULES: { label: 'Set places and check-in rules', hint: 'Where and how people check in', needs: ['LOCATION_MANAGE', 'PRESENCE_MANAGE'] },
  PEOPLE: { label: 'Manage people', hint: 'Invite, remove and give roles, up to their own access', needs: ['MEMBER_VIEW', 'MEMBER_MANAGE'] },
  ACTIVITY: { label: 'See the activity log', hint: 'Who did what, and when', needs: ['AUDIT_VIEW', 'MEMBER_VIEW'] },
  ORGANIZATION: { label: 'Edit the organization', hint: 'Its name and type', needs: ['ORGANIZATION_UPDATE'] },
}

/** Nobody can hand out more than they have. */
export const mayGive = (organization: Organization, access: Access[]) => access.every((a) => ACCESS[a].needs.every((p) => may(organization, p)))

/** Only a path on this site: a link must not be able to send people elsewhere after they sign in. */
export function safePath(path: string | undefined | null, fallback = '/app') {
  return path && /^\/(?![/\\])[^\\\s]*$/.test(path) ? path : fallback
}
