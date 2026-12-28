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
  /** playerId → turns taken since entering the board. Extra rolls after a 6 belong to the same turn. */
  turns: Record<number, number>
  /** The next roll is an extra one after a 6 */
  extraRoll: boolean
  /** Turns a friend needed, from a shared link */
  beat?: number
  /** Started by opening a friend's shared result */
  fromShare?: boolean
  /** Large names and dice, for a classroom screen */
  bigScreen?: boolean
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
    // Games saved by an older version lack these
    return { wins: {}, quickStart: false, turns: {}, extraRoll: false, ...saved } as GameState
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
    turns: {},
    extraRoll: false,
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
    turns: {},
    extraRoll: false,
  }
}

// ── Selectors ─────────────────────────────────

/** Returns the player whose turn it currently is. */
export function currentPlayer(state: GameState): GamePlayer {
  return state.players[state.currentPlayerIndex]
}

/** What kind of game this is, for the daily totals. */
export function gameKind(state: GameState): 'share_link' | 'computer' | 'classroom' | 'one_device' {
  if (state.fromShare) return 'share_link'
  if (state.players.some((p) => p.bot)) return 'computer'
  return state.bigScreen ? 'classroom' : 'one_device'
}

// ── Reducers ──────────────────────────────────

/** Returns the player who has reached cell 100, if any. */
export function findWinner(state: GameState): GamePlayer | undefined {
  return state.players.find((p) => state.positions[p.id] === 100)
}

/** Ends a roll: moves the player, counts the turn, and passes it on unless the roll was a 6 (immutable). */
export function finishRoll(state: GameState, playerId: number, value: number, toCell: number): GameState {
  const isNewTurn = !state.extraRoll && toCell > 0
  const won = toCell === 100
  const goesAgain = value === 6 && !won
  return {
    ...state,
    positions: { ...state.positions, [playerId]: toCell },
    turns: { ...state.turns, [playerId]: (state.turns[playerId] ?? 0) + (isNewTurn ? 1 : 0) },
    wins: won ? { ...state.wins, [playerId]: (state.wins[playerId] ?? 0) + 1 } : state.wins,
    extraRoll: goesAgain,
    currentPlayerIndex: goesAgain || won ? state.currentPlayerIndex : (state.currentPlayerIndex + 1) % state.players.length,
  }
}
