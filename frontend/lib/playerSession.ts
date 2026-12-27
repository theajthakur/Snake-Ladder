/**
 * Remembers the secret token for each online game this browser has joined.
 * It stays out of the URL so that sharing a game link never shares your seat.
 */
const KEY = 'snl_player_tokens'
const MAX_SAVED = 10

type SavedToken = { id: string; token: string }

function readAll(): SavedToken[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function savePlayerToken(gameId: string, playerId: string, token: string): void {
  const id = `${gameId}:${playerId}`
  const others = readAll().filter((entry) => entry.id !== id)
  localStorage.setItem(KEY, JSON.stringify([...others, { id, token }].slice(-MAX_SAVED)))
}

/** Returns null when this browser never joined the game as that player. */
export function loadPlayerToken(gameId: string, playerId: string): string | null {
  return readAll().find((entry) => entry.id === `${gameId}:${playerId}`)?.token ?? null
}
