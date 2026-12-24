/** Visits made without an account, kept on this device only: they are how a visitor can later delete their details. */
export interface Visit { sessionId: string; organizationName: string; sessionName: string; at: string; erasureToken: string; pickupCode?: string }

const KEY = 'attendaly.visits'
const DAY = 86_400_000

export function visits(): Visit[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(saved)) return []
    // A pickup code is of no use after the day, and other people may use this device
    const list = (saved as Visit[]).map((v) => (v.pickupCode && Date.parse(v.at) < Date.now() - DAY ? { ...v, pickupCode: undefined } : v))
    if (JSON.stringify(list) !== JSON.stringify(saved)) localStorage.setItem(KEY, JSON.stringify(list))
    return list
  } catch {
    return []
  }
}
export const rememberVisit = (visit: Visit) => localStorage.setItem(KEY, JSON.stringify([visit, ...visits()].slice(0, 100)))
export const forgetVisit = (erasureToken: string) => localStorage.setItem(KEY, JSON.stringify(visits().filter((v) => v.erasureToken !== erasureToken)))
