/** What the backend sends. Empty fields are left out of its answers, hence the question marks. */
export type Role = 'OWNER' | 'ADMIN' | 'USHER' | 'MEMBER'
export type Permission = 'ORGANIZATION_VIEW' | 'ORGANIZATION_UPDATE' | 'MEMBER_VIEW' | 'MEMBER_MANAGE' | 'LOCATION_MANAGE' | 'PRESENCE_MANAGE' | 'PRESENCE_DISPLAY' | 'PRESENCE_VERIFY'
  | 'ATTENDANCE_MANAGE' | 'ATTENDANCE_CHECK_IN' | 'GUEST_ASSIST' | 'QUEUE_MANAGE' | 'QUEUE_JOIN' | 'EVENT_MANAGE' | 'EVENT_CHECK_IN' | 'ANALYTICS_VIEW' | 'REPORT_VIEW' | 'AUDIT_VIEW'
export type Access = 'DOOR' | 'ATTENDANCE' | 'QUEUES' | 'EVENTS' | 'REPORTS' | 'PLACES_AND_RULES' | 'PEOPLE' | 'ACTIVITY' | 'ORGANIZATION'
export type OrganizationType = 'UNIVERSITY' | 'SCHOOL' | 'COMPANY' | 'HOSPITAL' | 'CHURCH' | 'EVENT_ORGANIZER' | 'GOVERNMENT' | 'TRAINING_CENTER' | 'OTHER'
export type SessionStatus = 'SCHEDULED' | 'OPEN' | 'CLOSED' | 'COMPLETED' | 'CANCELLED'
export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'OPEN' | 'CLOSED' | 'COMPLETED' | 'CANCELLED'
export type AttendanceStatus = 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT'
export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY'
export type Factor = 'QR' | 'PIN' | 'GPS' | 'NETWORK' | 'DEVICE' | 'NFC' | 'BLE'

export interface User { id: string; email: string; firstName: string; lastName: string; pictureUrl?: string; emailVerified: boolean; platformOperator: boolean; createdAt: string }
export interface Organization { id: string; name: string; slug: string; type: OrganizationType; createdAt: string; role: Role; roleName?: string; permissions: Permission[] }
/** A role an organization made for itself. */
export interface CustomRole { id: string; name: string; access: Access[] }
export interface Invitation { id: string; organizationId: string; organizationName: string; role: Role; roleName?: string; expiresAt: string }
export interface SentInvitation { id: string; email: string; role: Role; customRoleId?: string; status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'REVOKED'; createdAt: string; expiresAt: string }
export interface Person { id: string; email: string; firstName: string; lastName: string; pictureUrl?: string }
export interface WithUser<T> { user?: Person; details: T }
export interface Membership { id: string; userId: string; role: Role; customRoleId?: string; joinedAt: string }

export interface AttendanceSession {
  id: string; name: string; locationId?: string; presencePolicyId?: string; startsAt: string; endsAt: string; lateAfter?: string
  status: SessionStatus; guestCheckIn: boolean; childPickup: boolean; weeklyScheduleId?: string; opensAt?: string; closesAt?: string
}
export interface AttendanceRecord {
  id: string; attendanceSessionId: string; userId: string; status: AttendanceStatus; checkedInAt?: string; checkedOutAt?: string; createdAt: string
}
export interface WeeklySchedule {
  id: string; name: string; locationId?: string; presencePolicyId?: string; dayOfWeek: DayOfWeek; startTime: string; timeZone: string
  durationMinutes: number; lateAfterMinutes?: number; opensMinutesBefore: number; guestCheckIn: boolean; childPickup: boolean
}
export interface Guest {
  id: string; attendanceSessionId: string; kind: 'VISITOR' | 'CHILD'; name: string; phone?: string; guardianUserId?: string; guardianGuestId?: string
  status: AttendanceStatus; firstVisit?: boolean; source: 'SELF' | 'GUARDIAN' | 'STAFF'; checkedInAt: string; usesPickupCode: boolean; pickedUpAt?: string
}
export interface Child { id: string; name: string; lastCheckedInAt: string; attendanceSessionId: string; pickupCode?: string; pickedUpAt?: string }
export interface CheckInMethods { scan: boolean; type: boolean; either: boolean; location: boolean }
export interface ConsentNotice { version: number; text: string }
export interface GuestSession { sessionId: string; organizationName: string; sessionName: string; methods?: CheckInMethods; consent: ConsentNotice }
export interface GuestReceipt { erasureToken: string; pickupCode?: string }
export interface AddedGuests { guestIds: string[]; pickupCode?: string }

/** The point on the map is only there once someone gave it; the three go together. */
export interface Location { id: string; name: string; latitude?: number; longitude?: number; radiusMeters?: number; status: 'ACTIVE' | 'ARCHIVED' }
export interface Policy {
  id: string; name: string; locationId?: string; requireQr: boolean; requirePin: boolean; requireGeofence: boolean; scanOrType: boolean
  geofenceRadiusMeters?: number; challengeExpirationSeconds: number
}
export interface Challenge { id: string; type: 'QR' | 'PIN'; pin?: string; expiresAt: string }
export interface PresenceProgress { session: { id: string; status: string; expiresAt: string }; passed: Factor[]; remaining: Factor[] }

export interface Queue { id: string; name: string; capacity: number; status: 'OPEN' | 'CLOSED'; presencePolicyId?: string; locationId?: string; createdAt: string }
export type EntryStatus = 'WAITING' | 'CALLED' | 'SERVING' | 'SERVED' | 'EXITED' | 'SKIPPED'
export interface QueueEntry { id: string; userId: string; queueNumber: number; status: EntryStatus; joinedAt: string }
export interface QueueStatus {
  queueId: string; name: string; status: 'OPEN' | 'CLOSED'; capacity: number; occupied: number; waiting: number; nowServing: number[]
  mine?: { entryId: string; queueNumber: number; status: EntryStatus; position: number; estimatedWaitSeconds?: number }
}
export interface Event {
  id: string; name: string; description?: string; locationId?: string; presencePolicyId?: string; startsAt: string; endsAt: string; status: EventStatus
}
export interface EventCheckIn { id: string; userId: string; checkedInAt: string }

export interface Notification { id: string; title: string; body: string; readAt?: string; createdAt: string }
export interface AuditRecord { id: string; actorId?: string; action: string; resourceType: string; occurredAt: string }
export interface Analytics {
  attendanceCheckIns: number; lateRate?: number; peakAttendanceDay?: string; presencesVerified: number; verificationFailureRate?: number
  queueJoins: number; queueServed: number; queueAbandonmentRate?: number; averageWaitSeconds?: number; averageServiceSeconds?: number
  eventCheckIns: number; guestCheckIns: number; guestFirstVisits: number
}

export type ReportSection = 'MEMBERS' | 'VISITORS' | 'EVENTS' | 'QUEUES'
export interface SectionReport {
  section: ReportSection; totals: { total: number; attended: number; people: number }; statuses: { status: string; total: number }[]
  periods: { start: string; total: number; attended: number }[]; occasions: { id: string; name: string; at: string; total: number; attended: number }[]
}
/** Without dates when it is about one session, event or queue. */
export interface Report { organizationName: string; from?: string; to?: string; monthly: boolean; sections: SectionReport[] }
export interface ReportLine {
  user?: Person
  details: { id: string; occasionId: string; occasion: string; at: string; userId?: string; name?: string; phone?: string; type?: string; status: string; startedAt?: string; endedAt?: string }
}

/** For the people who run Attendaly: names and totals, never what happens inside an organization. */
export interface PlatformUser extends Person { status: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'; emailVerified: boolean; platformOperator: boolean; createdAt: string }
export interface UserStatistics { active: number; suspended: number; closed: number; unverified: number; joinedRecently: number }
export interface PlatformOrganization { id: string; name: string; slug: string; type: OrganizationType; status: 'ACTIVE' | 'SUSPENDED'; createdAt: string; members: number }
export interface PlatformOrganizationDetails { organization: PlatformOrganization; owners: Person[] }
export interface OrganizationStatistics { active: number; suspended: number; createdRecently: number }
export interface PlatformAnalytics { summary: Analytics; activeOrganizations: number; days: { day: string; checkIns: number }[] }
export interface EventBacklog { waiting: number; failed: number }
export interface FailedEvent { id: string; eventType: string; module: string; organizationId?: string; occurredAt: string; retryCount: number; lastError?: string }

/** Metres around a place that count as being there, unless someone chooses otherwise. */
export const USUAL_RADIUS = 150
