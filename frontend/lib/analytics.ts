/**
 * Play tracking through the Google Analytics tag loaded in app/layout.tsx.
 * The tag follows the visitor's cookie consent choice. Never send names or IDs.
 */
type PlayEvent =
  | { name: 'game_started'; params: { mode: 'offline' | 'computer' | 'online'; players: number } }
  | { name: 'game_finished'; params: { mode: 'offline' | 'computer' | 'online'; players: number; result?: 'won' | 'lost' } }
  | { name: 'rematch'; params: { mode: 'offline' | 'computer' | 'online' } }
  | { name: 'invite_shared'; params: { method: 'whatsapp' | 'copy_link' } }
  | { name: 'room_created'; params: { players: number; visibility: 'public' | 'private' } }
  | { name: 'room_joined'; params: { source: 'code' | 'link' | 'open_list' | 'play_now' } }
  | { name: 'room_left_waiting'; params: { next: 'menu' | 'computer' } }

declare global {
  interface Window {
    gtag?: (command: 'event', name: string, params: object) => void
  }
}

export function trackEvent<N extends PlayEvent['name']>(
  name: N,
  params: Extract<PlayEvent, { name: N }>['params'],
): void {
  if (typeof window === 'undefined') return
  window.gtag?.('event', name, params)
}
