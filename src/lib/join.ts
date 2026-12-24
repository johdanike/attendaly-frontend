const KEY = 'attendaly.join-code'

/** The code sits after the #, which never reaches a server or its logs. */
export const joinLink = (origin: string, code: string) => `${origin}/join#${encodeURIComponent(code)}`

/** Remembers the code in this tab, so it survives signing in or signing up on the way. */
export function keepJoinCode(hash: string) {
  let code = ''
  try { code = decodeURIComponent(hash.replace(/^#/, '')) } catch { /* not one of our links */ }
  if (/^[A-Za-z0-9-]{4,20}$/.test(code)) sessionStorage.setItem(KEY, code)
}
export const keptJoinCode = () => sessionStorage.getItem(KEY) ?? ''
export const forgetJoinCode = () => sessionStorage.removeItem(KEY)
