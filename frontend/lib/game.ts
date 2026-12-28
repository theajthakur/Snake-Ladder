import api from './api';
import { leaderboardId } from './leaderboard';
import type { ReactionKey } from './reactions';

export interface PlayerStatus {
  player_id: string;
  name: string;
  position: number;
  turn_count: number;
  is_winner: boolean;
  is_activated: boolean;
  has_left?: boolean;
  /** Games won in this room, across rematches */
  wins?: number;
  wants_rematch?: boolean;
}

export interface JoinedPlayer extends PlayerStatus {
  /** Secret proving who you are. Only returned to the player who joined. */
  token?: string;
}

export interface Roll {
  /** Increases by one with every roll in the game */
  seq: number;
  player_id: string;
  value: number;
  from_position: number;
  to_position: number;
}

export interface Reaction {
  /** Increases by one with every reaction in the room */
  seq: number;
  player_id: string;
  reaction: string;
}

export interface GameState {
  game_id: string;
  player_statuses: Record<string, PlayerStatus>;
  current_turn: string;
  player_size: number;
  game_started: boolean;
  winner: string | null;
  last_roll_value: number;
  last_roll_player: string;
  /** The current player rolled a 6 and may roll again */
  is_extra_roll?: boolean;
  /** The latest rolls, oldest first */
  recent_rolls?: Roll[];
  /** The latest reactions, oldest first */
  recent_reactions?: Reaction[];
  /** Goes up by one with every rematch */
  round?: number;
}

export interface StartGameResponse {
  message: string;
  game_id: string;
  player_size: number;
}

export interface JoinGameResponse {
  message: string;
  game: JoinedPlayer;
}

export interface ThrowDiceResult {
  value: number;
  position: number;
  seq?: number;
  turn: string;
}

export interface ThrowDiceResponse {
  message: string;
  game: ThrowDiceResult;
}

export interface SystemStatusResponse {
  status: string;
  total_games: number;
  active_games: number;
  completed_games: number;
  total_players: number;
  memory_usage_mb: number;
}

/**
 * Start a new game lobby
 * @param playerSize Number of players (1 to 4)
 * @param isPublic Whether the lobby should be publicly listable
 * @param quickStart Whether everyone starts on cell 1 instead of needing a 6
 */
export async function startGame(playerSize: number, isPublic: boolean, quickStart: boolean): Promise<StartGameResponse> {
  const response = await api.post<StartGameResponse>('/start-game', {
    player_size: playerSize,
    is_public: isPublic,
    quick_start: quickStart,
  });
  return response.data;
}

function createRequestId(): string {
  // randomUUID is missing on plain-http pages, such as a phone testing over the LAN
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const tokenHeader = (token?: string | null) => (token ? { 'X-Player-Token': token } : {});

/**
 * Join an existing game lobby
 * @param gameId The UUID of the game
 * @param name The nickname of the player joining
 */
export async function joinGame(gameId: string, name: string): Promise<JoinGameResponse> {
  const response = await api.post<JoinGameResponse>('/join-game', {
    game_id: gameId,
    name: name,
    // Lets the server recognise an automatic retry instead of adding a second player
    request_id: createRequestId(),
    leaderboard_id: leaderboardId(),
  });
  return response.data;
}

/**
 * Throw dice for a player in a game
 * @param gameId The UUID of the game
 * @param playerId The UUID of the player taking the turn
 * @param token The player's secret token
 */
export async function throwDice(gameId: string, playerId: string, token: string): Promise<ThrowDiceResponse> {
  const response = await api.post<ThrowDiceResponse>('/throw-dice', {
    game_id: gameId,
    player_id: playerId,
    player_token: token || undefined,
  }, {
    // Never roll twice: if the reply is lost, the next poll shows the roll anyway
    retries: 0,
  });
  return response.data;
}

/**
 * Leave a waiting lobby or a running game
 */
export async function leaveGame(gameId: string, token: string): Promise<void> {
  await api.post('/leave-game', { game_id: gameId, player_token: token }, { retries: 0 });
}

/**
 * Ask for another game in the same room. It starts once everyone still there has asked.
 */
export async function requestRematch(gameId: string, token: string): Promise<void> {
  await api.post('/rematch', { game_id: gameId, player_token: token });
}

/** Show a reaction to everyone in the room */
export async function sendReaction(gameId: string, token: string, reaction: ReactionKey): Promise<void> {
  // A reaction that arrives late is worse than one that is lost
  await api.post('/react', { game_id: gameId, player_token: token, reaction }, { retries: 0 });
}

/** True when the server says the room no longer exists. */
export function isGameGone(error: unknown): boolean {
  return (error as { status?: number } | null)?.status === 404;
}

/**
 * Retrieve system health check metrics status
 */
export async function getSystemStatus(): Promise<SystemStatusResponse> {
  const response = await api.get<SystemStatusResponse>('/test');
  return response.data;
}

/**
 * Fetch the full current state of a specific game session
 * @param gameId The UUID of the game
 * @param token Your player token, which tells the server you are still here
 */
export async function getGameState(gameId: string, token?: string | null): Promise<GameState> {
  const response = await api.get<GameState>('/game-state', {
    params: { game_id: gameId },
    headers: tokenHeader(token),
  });
  return response.data;
}

export interface GamePlayerInfo {
  name: string;
  id: string;
}

export interface GameDetailResponse {
  game_id: string;
  players: GamePlayerInfo[];
  game_size: number;
}

/**
 * Fetch game details for the waiting lobby
 * @param gameId The UUID of the game
 * @param token Your player token, which keeps the room open while you wait
 */
export async function getGameDetail(gameId: string, token?: string | null): Promise<GameDetailResponse> {
  const response = await api.get<GameDetailResponse>('/game-detail', {
    params: { game_id: gameId },
    headers: tokenHeader(token),
  });
  return response.data;
}

export interface OpenRoomInfo {
  gameId: string;
  game_id: string;
  players: string[];
  player_count: number;
  game_size: number;
  /** One more player starts the game right away */
  ready?: boolean;
}

/**
 * Fetch all open game rooms that are not full
 */
export async function getOpenRooms(): Promise<OpenRoomInfo[]> {
  const response = await api.get<OpenRoomInfo[]>('/game/open-rooms');
  return response.data;
}

// Long enough for an awake server, short enough that nobody minds the wait
const MATCH_TIMEOUT_MS = 1500;

/**
 * Join someone who is waiting in a public room right now.
 * Returns null when nobody is, or when the server is slow or unreachable.
 */
export async function joinWaitingPlayer(name: string): Promise<{ gameId: string; player: JoinedPlayer } | null> {
  try {
    const response = await api.get<OpenRoomInfo[]>('/game/open-rooms', { timeout: MATCH_TIMEOUT_MS, retries: 0 });
    const room = response.data.find((r) => r.ready);
    if (!room) return null;
    const joined = await joinGame(room.game_id, name);
    return { gameId: room.game_id, player: joined.game };
  } catch {
    // Somebody else may have taken the seat first
    return null;
  }
}
