/** Visits made without an account, kept on this device only: they are how a visitor can later delete their details. */
export interface Visit { sessionId: string; organizationName: string; sessionName: string; at: string; erasureToken: string; pickupCode?: string }

const KEY = 'attendaly.visits'

export function visits(): Visit[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? (saved as Visit[]) : []
  } catch {
    return []
  }
}
export const rememberVisit = (visit: Visit) => localStorage.setItem(KEY, JSON.stringify([visit, ...visits()].slice(0, 100)))
export const forgetVisit = (erasureToken: string) => localStorage.setItem(KEY, JSON.stringify(visits().filter((v) => v.erasureToken !== erasureToken)))
