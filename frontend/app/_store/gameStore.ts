/**
 * gameStore.ts
 * Lightweight localStorage-backed game state.
 * No external dependencies — just plain JSON.
 */
import { createBot, type Bot } from '@/lib/bots'

export interface GamePlayer {
  id: 0 | 1 | 2 | 3
  name: string
  /** Rolls automatically, with this personality */
  bot?: Bot
}

export interface GameState {
  /** Active players for this session */
  players: GamePlayer[]
  /** Index into players[] whose turn it is */
  currentPlayerIndex: number
  /** playerId → current board cell (0 = not yet entered) */
  positions: Record<number, number>
  /** playerId → games won since these players started, across rematches */
  wins: Record<number, number>
  /** Everyone starts on cell 1 instead of needing a 6 to enter */
  quickStart: boolean
}

const KEY = 'snl_game_state'

// ── Persistence ───────────────────────────────

export function saveGameState(state: GameState): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(KEY, JSON.stringify(state))
}

export function loadGameState(): GameState | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(KEY)
  if (!raw) return null
  try {
    const saved = JSON.parse(raw)
    // Games saved before rematches and quick start existed lack these
    return { wins: {}, quickStart: false, ...saved } as GameState
  } catch {
    return null
  }
}

export function clearGameState(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(KEY)
}

// ── Factory ───────────────────────────────────

function startPositions(players: GamePlayer[], quickStart: boolean): Record<number, number> {
  return Object.fromEntries(players.map((p) => [p.id, quickStart ? 1 : 0]))
}

/** Create a fresh game state for the given players. */
export function createNewGame(players: GamePlayer[], quickStart: boolean): GameState {
  return {
    players,
    currentPlayerIndex: 0,
    positions: startPositions(players, quickStart),
    wins: {},
    quickStart,
  }
}

/** Create a quick match for one person against a bot they didn't just play. */
export function createBotGame(): GameState {
  const bot = createBot(loadGameState()?.players.find((p) => p.bot)?.bot)
  return createNewGame([
    { id: 0, name: 'You' },
    { id: 1, name: bot.name, bot },
  ], true)
}

/** Same players again. The player after the winner goes first. */
export function createRematch(state: GameState): GameState {
  const winnerIndex = state.players.findIndex((p) => state.positions[p.id] === 100)
  return {
    ...state,
    currentPlayerIndex: (winnerIndex + 1) % state.players.length,
    positions: startPositions(state.players, state.quickStart),
  }
}

// ── Selectors ─────────────────────────────────

/** Returns the player whose turn it currently is. */
export function currentPlayer(state: GameState): GamePlayer {
  return state.players[state.currentPlayerIndex]
}

// ── Reducers ──────────────────────────────────

/** Returns the player who has reached cell 100, if any. */
export function findWinner(state: GameState): GamePlayer | undefined {
  return state.players.find((p) => state.positions[p.id] === 100)
}

/** Advance to the next player's turn (immutable). */
export function nextTurn(state: GameState): GameState {
  return {
    ...state,
    currentPlayerIndex:
      (state.currentPlayerIndex + 1) % state.players.length,
  }
}

/** Put the winner on cell 100 and add to their score (immutable). */
export function finishGame(state: GameState, winnerId: number): GameState {
  return {
    ...movePlayer(state, winnerId, 100),
    wins: { ...state.wins, [winnerId]: (state.wins[winnerId] ?? 0) + 1 },
  }
}

/** Move a player to a new cell (immutable). */
export function movePlayer(
  state: GameState,
  playerId: number,
  toCell: number,
): GameState {
  return {
    ...state,
    positions: { ...state.positions, [playerId]: toCell },
  }
}
