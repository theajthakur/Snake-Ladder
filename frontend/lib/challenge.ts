import api from './api'

export interface ChallengeMove {
  value: number
  from_position: number
  to_position: number
}

export interface Challenge {
  /** YYYY-MM-DD, in India */
  day: string
  min_guess: number
  max_guess: number
  /** These stay null until you have guessed */
  guess: number | null
  turns: number | null
  rolls: ChallengeMove[] | null
  /** Percentage of the other players whose guess was further off, once enough people have played */
  closer_than: number | null
  streak: number
  best_streak: number
  played: number
}

const KEY = 'snl_challenge'

interface Saved {
  /** Secret from the server that proves which streak is yours */
  token?: string
  /** A copy for the home page. The server has the real one, so changing it here changes nothing. */
  streak?: number
  day?: string
  /** The day whose game has already been watched to the end */
  watched?: string
}

function load(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return saved && typeof saved === 'object' ? saved : {}
  } catch {
    return {}
  }
}

function save(changes: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...load(), ...changes }))
  } catch {
    // Without storage the challenge still works, but the streak starts again next time
  }
}

export async function getChallenge(): Promise<Challenge> {
  const { token } = load()
  const { data } = await api.get<Challenge>('/challenge', {
    headers: token ? { 'X-Challenge-Token': token } : {},
    retries: 1,
  })
  if (data.guess !== null) save({ streak: data.streak, day: data.day })
  return data
}

/** How many people are playing now, or null when the server doesn't know. */
export async function getPlayersOnline(): Promise<number | null> {
  const { data } = await api.get<{ online: number | null }>('/daily-player-online', { retries: 0 })
  return data.online
}

export async function sendGuess(guess: number): Promise<Challenge> {
  const { data } = await api.post<Challenge & { token: string | null }>(
    '/challenge',
    { guess, token: load().token },
    { retries: 0 },
  )
  save({ streak: data.streak, day: data.day, ...(data.token && { token: data.token }) })
  return data
}

export const wasWatched = (day: string) => load().watched === day
export const setWatched = (day: string) => save({ watched: day })

/** Today's date in India, as YYYY-MM-DD */
const indianDay = (daysAgo = 0) => new Date(Date.now() + 5.5 * 3_600_000 - daysAgo * 86_400_000).toISOString().slice(0, 10)

/** What this browser remembers, for the home page. */
export function savedStreak(): { streak: number; playedToday: boolean } {
  const { streak, day } = load()
  const playedToday = day === indianDay()
  const alive = playedToday || day === indianDay(1)
  return { streak: alive && typeof streak === 'number' ? streak : 0, playedToday }
}
