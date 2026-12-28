/**
 * Google Analytics. Its script is only downloaded after the visitor allows analytics cookies.
 * Never send names or IDs.
 */
const MEASUREMENT_ID = 'G-XSETY6LP77'

let enabled = false
let loaded = false

type PlayEvent =
  | { name: 'game_started'; params: { mode: 'offline' | 'computer' | 'online'; players: number } }
  | { name: 'game_finished'; params: { mode: 'offline' | 'computer' | 'online'; players: number; result?: 'won' | 'lost' } }
  | { name: 'rematch'; params: { mode: 'offline' | 'computer' | 'online' } }
  | { name: 'result_shared'; params: { mode: 'offline' | 'computer' | 'online' | 'daily' } }
  | { name: 'challenge_played'; params: { streak: number } }
  | { name: 'invite_shared'; params: { method: 'whatsapp' | 'copy_link' } }
  | { name: 'room_created'; params: { players: number; visibility: 'public' | 'private' } }
  | { name: 'room_joined'; params: { source: 'code' | 'link' | 'open_list' | 'play_now' } }
  | { name: 'room_left_waiting'; params: { next: 'menu' | 'computer' } }

declare global {
  interface Window {
    /** Defined in app/layout.tsx */
    gtag?: (...args: unknown[]) => void
  }
}

export function setAnalyticsAllowed(allowed: boolean): void {
  enabled = allowed
  if (!allowed || loaded) return
  loaded = true
  window.gtag?.('js', new Date())
  window.gtag?.('config', MEASUREMENT_ID)
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`
  document.head.append(script)
}

export function trackEvent<N extends PlayEvent['name']>(
  name: N,
  params: Extract<PlayEvent, { name: N }>['params'],
): void {
  if (enabled) window.gtag?.('event', name, params)
}
