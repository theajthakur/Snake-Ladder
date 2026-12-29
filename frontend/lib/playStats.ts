/**
 * Counts games, shares and returning players for the site's own totals.
 * No name or ID is sent, only what happened. The browser sends it in the background, so nobody waits.
 */
type Kind = 'computer' | 'one_device' | 'classroom' | 'share_link' | 'daily'
type Shared = 'result' | 'daily' | 'invite'
type Count = `started.${Kind}` | `finished.${Kind}` | `shared.${Shared}` | `opened.${Shared}`

const URL = `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'}/played`
const KEY = 'snl_visits'
const CONSENT_KEY = 'snake_ladder_consent_v2'

interface Visits {
  /** First day this browser played. Missing for people who played before this was counted. */
  first?: string
  last: string
  /** Number of different days played */
  days: number
}

let openedShare = false

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

const isRobot = () => navigator.webdriver
  || /bot|crawl|spider|lighthouse|headless|facebookexternalhit|facebookcatalog|meta-external|preview/i.test(navigator.userAgent)

/** Apps open shared links by themselves to show a preview, often as a normal browser. Only a person taps or types. */
let touched = false
let waiting: object[] = []
const TOUCHES = ['pointerdown', 'keydown', 'click'] as const

function onTouch(event: Event): void {
  if (!event.isTrusted) return
  touched = true
  TOUCHES.forEach((type) => window.removeEventListener(type, onTouch, true))
  waiting.forEach(post)
  waiting = []
}

if (typeof window !== 'undefined') {
  touched = navigator.userActivation?.hasBeenActive ?? false
  if (!touched) TOUCHES.forEach((type) => window.addEventListener(type, onTouch, true))
}

function post(body: object): void {
  try {
    if (!isRobot()) navigator.sendBeacon(URL, JSON.stringify(body))
  } catch {
    // Counting must never disturb a game
  }
}

/** Waits for the first tap or key press. A page that is only loaded counts nothing. */
function send(body: object): void {
  if (touched) post(body)
  else waiting.push(body)
}

/** Reported once a day, with the first game. Nothing is remembered for people who refused analytics. */
function countPlayer(): void {
  try {
    if (read<{ analyticsStorage?: boolean }>(CONSENT_KEY)?.analyticsStorage === false) {
      localStorage.removeItem(KEY)
      return
    }
    const today = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10)
    const saved = read<Visits>(KEY)
    if (saved?.last === today) return
    const playedBefore = !saved && (read<{ played?: number }>('snl_player_stats')?.played ?? 0) > 0
    const before = saved?.days ?? (playedBefore ? 1 : 0)
    const first = saved ? saved.first : playedBefore ? undefined : today
    localStorage.setItem(KEY, JSON.stringify({ first, last: today, days: before + 1 } satisfies Visits))
    send({ player: { first, days_before: before, from_share: openedShare } })
  } catch {
    // Storage is blocked, so this person can't be recognised
  }
}

export function countPlay(name: Count): void {
  if (name.startsWith('started.')) countPlayer()
  send({ counts: [name] })
}

/** The server counts online games itself, but not who plays them. */
export const countOnlinePlayer = countPlayer

/** Someone followed a link that another player sent, and then used the page. */
export function countOpenedShare(what: Shared): void {
  openedShare = true
  const [page] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  if (page?.type !== 'reload') countPlay(`opened.${what}`)
}
