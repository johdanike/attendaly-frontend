import type { Role } from './types'

/** Mirrors the backend's roles so the app only offers what will work. The backend still checks every request. */
export const manages = (role: Role) => role === 'OWNER' || role === 'ADMIN'
export const helpsAtDoor = (role: Role) => manages(role) || role === 'USHER'
export const takesPart = (role: Role) => role === 'MEMBER' || role === 'USHER'

/** Only a path on this site: a link must not be able to send people elsewhere after they sign in. */
export function safePath(path: string | undefined | null, fallback = '/app') {
  return path && /^\/(?![/\\])[^\\\s]*$/.test(path) ? path : fallback
}
