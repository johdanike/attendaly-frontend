import { request } from './api'

/** Whose notifications this browser shows, so the next person to sign in here does not get them. */
const OWNER = 'attendaly.push-owner'

export type PushState = 'on' | 'off' | 'blocked' | 'unsupported'

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

async function current(): Promise<PushSubscription | null> {
  if (!supported()) return null
  return (await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription()) ?? null
}

export async function pushState(userId: string): Promise<PushState> {
  if (!supported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  return await current() && localStorage.getItem(OWNER) === userId ? 'on' : 'off'
}

/** Call straight from a click: browsers only ask people who just did something. */
export async function turnOnPush(userId: string, key: string): Promise<PushState> {
  const answer = await Notification.requestPermission()
  if (answer !== 'granted') return answer === 'denied' ? 'blocked' : 'off'
  await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  const registration = await navigator.serviceWorker.ready
  await (await registration.pushManager.getSubscription())?.unsubscribe() // it may be from another person or an older key
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  const { endpoint, keys } = subscription.toJSON()
  try {
    await request('POST', '/notifications/devices', { endpoint, publicKey: keys?.p256dh, secret: keys?.auth })
  } catch (e) {
    await subscription.unsubscribe()
    throw e
  }
  localStorage.setItem(OWNER, userId)
  return 'on'
}

/** Never fails: giving up the subscription here is enough, telling the backend is a courtesy. */
export async function turnOffPush() {
  localStorage.removeItem(OWNER)
  try {
    const subscription = await current()
    if (!subscription) return
    const { endpoint } = subscription
    await subscription.unsubscribe()
    await request('DELETE', '/notifications/devices', { endpoint })
  } catch { /* the push service reports it gone */ }
}

/** For whoever signs in on a browser someone else left notifications on in. */
export async function dropForeignPush(userId: string) {
  if (localStorage.getItem(OWNER) !== null && localStorage.getItem(OWNER) !== userId) await turnOffPush()
}
