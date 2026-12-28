import api from './api'

export interface BoardEntry {
  rank: number
  /** Player nickname (null only for legacy cached responses) */
  name: string | null
  turns: number
  is_you: boolean
}

export interface MonthEntry {
  rank: number
  name: string
  turns: number
  /** YYYY-MM-DD */
  day: string
  is_you: boolean
}

export interface Leaderboard {
  /** Today's board is still hidden, and the entries are yesterday's */
  locked: boolean
  day: string
  entries: BoardEntry[]
  month: string
  monthly: MonthEntry[]
  /** The month before, and its top 3 */
  last_month: string
  champions: MonthEntry[]
}

export interface GameResult {
  /** This win was saved for the leaderboard */
  counted: boolean
  turns: number | null
  locked: boolean
  /** Your place today, if you are in the top 20 */
  rank: number | null
  best_turns: number | null
  first_turns: number | null
  last_turns: number | null
}

const KEY = 'snl_leaderboard_id'

/** A random ID that gives this browser one place on the leaderboard. Undefined when storage is blocked. */
export function leaderboardId(): string | undefined {
  try {
    let id = localStorage.getItem(KEY)
    if (!id) {
      // randomUUID is missing on plain-http pages
      id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
      localStorage.setItem(KEY, id)
    }
    return id
  } catch {
    return undefined
  }
}

export async function getLeaderboard(): Promise<Leaderboard> {
  const id = leaderboardId()
  const response = await api.get<Leaderboard>('/leaderboard', {
    headers: id ? { 'X-Leaderboard-Id': id } : {},
    retries: 1,
  })
  return response.data
}

/** How the finished game compares with today's leaderboard. */
export async function getGameResult(gameId: string, token: string): Promise<GameResult> {
  const response = await api.get<GameResult>('/game-result', {
    params: { game_id: gameId },
    headers: { 'X-Player-Token': token },
    retries: 0,
  })
  return response.data
}

/** 1st, 2nd, 3rd, 4th, 11th, 21st */
export function ordinal(n: number): string {
  const rest = n % 100
  const suffix = rest >= 11 && rest <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th')
  return `${n}${suffix}`
}
