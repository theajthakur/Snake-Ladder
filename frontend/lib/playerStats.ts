/** Wins and streaks against others, kept in this browser only. */
const KEY = 'snl_player_stats'

export interface PlayerStats {
  played: number
  won: number
  streak: number
  bestStreak: number
}

const count = (value: unknown) => (typeof value === 'number' && value >= 0 ? value : 0)

export function loadStats(): PlayerStats {
  let saved: Partial<PlayerStats> | null = null
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    // Unreadable or blocked storage: start from zero
  }
  return {
    played: count(saved?.played),
    won: count(saved?.won),
    streak: count(saved?.streak),
    bestStreak: count(saved?.bestStreak),
  }
}

export function recordResult(won: boolean): void {
  const old = loadStats()
  const streak = won ? old.streak + 1 : 0
  try {
    localStorage.setItem(KEY, JSON.stringify({
      played: old.played + 1,
      won: old.won + (won ? 1 : 0),
      streak,
      bestStreak: Math.max(old.bestStreak, streak),
    } satisfies PlayerStats))
  } catch {
    // Private browsing can block storage; the game still works without stats
  }
}
