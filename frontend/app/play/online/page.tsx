'use client'

/**
 * app/play/online/page.tsx — Online Multiplayer Game board + dice + animation
 *
 * Connects to the backend FastAPI server to sync board states in real-time.
 */
import React, { useCallback, useEffect, useRef, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { ContainRect } from '@/app/_utils/boardGeometry'
import { snakeMap, ladderMap } from '@/app/data/boardData'
import { createBotGame, saveGameState } from '@/app/_store/gameStore'
import {
  startGame as apiStartGame,
  joinGame as apiJoinGame,
  throwDice as apiThrowDice,
  leaveGame as apiLeaveGame,
  requestRematch,
  sendReaction,
  getGameState,
  isGameGone,
  type GameState,
} from '@/lib/game'
import { randomNickname } from '@/lib/nicknames'
import { loadPlayerToken, savePlayerToken } from '@/lib/playerSession'
import { trackEvent } from '@/lib/analytics'
import { recordResult } from '@/lib/playerStats'
import { reactionEmoji, type ReactionKey } from '@/lib/reactions'

import BoardBackground from '@/app/_components/BoardBackground'
import BoardGrid, { type BoardPrediction } from '@/app/_components/BoardGrid'
import PlayerPanel from '@/app/_components/PlayerPanel'
import DiceRoller from '@/app/_components/DiceRoller'
import SlidingToken from '@/app/_components/SlidingToken'
import PredictionPanel from '@/app/_components/PredictionPanel'
import { soundManager } from '@/app/_utils/sound'
import SoundToggleButton from '@/app/_components/SoundToggleButton'
import GamingButton from '@/app/_components/GamingButton'
import InviteShare from '@/app/_components/InviteShare'
import LobbyShell from '@/app/_components/LobbyShell'
import OnlineLobby, { type RoomSettings } from '@/app/_components/OnlineLobby'
import PlayerToken from '@/app/_components/PlayerToken'
import { ErrorNote, FIELD, LABEL } from '@/app/_components/FormControls'
import { ReactionBar, ReactionFeed, useReactionFeed } from '@/app/_components/Reactions'
import { ScoreLine, StatsLine } from '@/app/_components/ResultSummary'
import { AlertTriangle, Trophy, Home } from 'lucide-react'


const STEP_MS = 180
const SLIDE_PAUSE_MS = 380
const SETTLE_MS = 220
// Further behind than this (say, a sleeping tab) and we jump straight to the current board
const MAX_REPLAYED_ROLLS = 4
const POLL_MS = 1200

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

type VisualState =
  | { type: 'idle' }
  | { type: 'stepping'; playerId: string; pos: number }
  | { type: 'sliding'; playerId: string; fromCell: number; toCell: number }

function withPosition(state: GameState, playerId: string, position: number): GameState {
  const player = state.player_statuses[playerId]
  if (!player) return state
  return {
    ...state,
    player_statuses: { ...state.player_statuses, [playerId]: { ...player, position } },
  }
}

/** The board as it was before anyone rolled in this round. */
function resetBoard(state: GameState): GameState {
  const players = Object.entries(state.player_statuses).map(([id, player]) => {
    const firstRoll = state.recent_rolls?.find((r) => r.player_id === id)
    return [id, { ...player, position: firstRoll?.from_position ?? player.position }]
  })
  return { ...state, winner: null, player_statuses: Object.fromEntries(players) }
}

const LOSER_QUOTES = [
  "Better luck next time. Keep climbing.",
  "Every fall is a chance to climb higher.",
  "The snakes are tricky, but there is always a next time.",
  "You’ll get them in the next game.",
  "Good game. The ladders are waiting for your comeback.",
  "Don't lose heart. The next game could be yours."
]

function OnlinePlayContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [gameId, setGameId] = useState<string | null>(null)
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [token, setToken] = useState('')
  const [expired, setExpired] = useState(false)

  const [gridRect, setGridRect] = useState<ContainRect | null>(null)
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [winner, setWinner] = useState<string | null>(null)
  const [rematchAsked, setRematchAsked] = useState(false)
  const [loserQuote, setLoserQuote] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const [visualState, setVisualState] = useState<VisualState>({ type: 'idle' })

  const [onlineName, setOnlineName] = useState(randomNickname)
  // Room code from a friend's link: ask for a name and nothing else
  const [invitedTo, setInvitedTo] = useState<string | null>(null)
  const [joining, setJoining] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [diceValue, setDiceValue] = useState<number>(1)
  const [diceRolling, setDiceRolling] = useState(false)

  const containerRef = useRef<HTMLDivElement>(null)
  const busyRef = useRef(false)
  const slideResolveRef = useRef<(() => void) | null>(null)
  const lastRollSeqRef = useRef<number | null>(null)
  const finishReportedRef = useRef(false)
  const roundRef = useRef(1)
  const lastReactionSeqRef = useRef<number | null>(null)
  const { shown: shownReactions, show: showReaction } = useReactionFeed()

  useEffect(() => { busyRef.current = busy }, [busy])

  // Sync state from query params on mount
  useEffect(() => {
    const gid = searchParams.get('game_id')
    const pid = searchParams.get('player_id')
    if (!gid) return

    const savedToken = pid ? loadPlayerToken(gid, pid) : null
    if (savedToken === null) {
      // Someone else's link: offer to join that room as a new player
      setInvitedTo(gid)
      return
    }
    setGameId(gid)
    setPlayerId(pid)
    setToken(savedToken)
  }, [searchParams])

  const reportFinish = useCallback((won: boolean, players: number) => {
    if (finishReportedRef.current) return
    finishReportedRef.current = true
    recordResult(won)
    trackEvent('game_finished', { mode: 'online', players, result: won ? 'won' : 'lost' })
  }, [])

  // ── Dice rolling sound control ─────────────────────────────────────────────
  useEffect(() => {
    if (diceRolling) {
      soundManager.playDiceRoll()
    } else {
      soundManager.stopDiceRoll()
    }
  }, [diceRolling])

  const boardOpen = gameState?.game_started ?? false
  useEffect(() => {
    if (boardOpen) soundManager.preload()
  }, [boardOpen])

  /** Plays one roll on the board: step cell by cell, then slide on a snake or ladder. */
  const animateRoll = useCallback(async (pid: string, oldPos: number, rollVal: number, targetPos: number) => {
    if (targetPos !== oldPos) {
      if (oldPos === 0) {
        soundManager.play('firstSix')
        setVisualState({ type: 'stepping', playerId: pid, pos: 1 })
        await wait(500)
      } else {
        const rawDest = oldPos + rollVal
        for (let p = oldPos + 1; p <= rawDest; p++) {
          setVisualState({ type: 'stepping', playerId: pid, pos: p })
          soundManager.play('step')
          await wait(STEP_MS)
        }

        if (targetPos !== rawDest) {
          await wait(SLIDE_PAUSE_MS)
          soundManager.play(targetPos > rawDest ? 'ladder' : 'snake')
          await new Promise<void>((resolve) => {
            slideResolveRef.current = resolve
            setVisualState({ type: 'sliding', playerId: pid, fromCell: rawDest, toCell: targetPos })
          })
        }
      }
    }
    await wait(SETTLE_MS)
  }, [])

  /** Shows reactions from the others that arrived since the last poll. */
  const showNewReactions = useCallback((game: GameState) => {
    const reactions = game.recent_reactions ?? []
    const lastSeq = lastReactionSeqRef.current
    const newestSeq = reactions[reactions.length - 1]?.seq ?? 0
    lastReactionSeqRef.current = Math.max(lastSeq ?? 0, newestSeq)
    // Reactions from before this page was opened stay in the past
    if (lastSeq === null) return

    for (const r of reactions) {
      // Your own already showed when you tapped it
      if (r.seq <= lastSeq || r.player_id === playerId) continue
      const emoji = reactionEmoji(r.reaction)
      const seat = Object.keys(game.player_statuses).indexOf(r.player_id)
      if (!emoji || seat < 0) continue
      showReaction({ playerId: seat as 0 | 1 | 2 | 3, name: game.player_statuses[r.player_id].name, emoji })
    }
  }, [playerId, showReaction])

  // Poll backend for game status updates
  useEffect(() => {
    if (!gameId || !playerId) return
    let stopped = false
    let fetching = false

    const poll = async () => {
      if (stopped || fetching) return

      try {
        fetching = true
        const activeGame = await getGameState(gameId, token).finally(() => { fetching = false })
        if (stopped) return

        // Reactions show at once, even in the middle of a roll
        showNewReactions(activeGame)

        // Never overwrite the board during an animation or a local roll
        if (busyRef.current) return

        if (!activeGame.player_statuses[playerId]) {
          // The others started a rematch while this player was away
          stopped = true
          setWinner(null)
          setExpired(true)
          return
        }

        const round = activeGame.round ?? 1
        if (round < roundRef.current) return
        if (round > roundRef.current) {
          roundRef.current = round
          // On the first load (null) there is no earlier round to clear
          if (lastRollSeqRef.current !== null) {
            lastRollSeqRef.current = 0
            finishReportedRef.current = false
            setWinner(null)
            setLoserQuote('')
            setRematchAsked(false)
            setDiceValue(1)
            // Show the empty board first, so a roll made since then can be replayed on it
            setGameState((s) => s ? resetBoard(activeGame) : s)
          }
        }

        const rolls = activeGame.recent_rolls ?? []
        const newestSeq = rolls[rolls.length - 1]?.seq ?? 0
        const lastSeq = lastRollSeqRef.current

        // A slow reply from before a roll we have already shown
        if (lastSeq !== null && newestSeq < lastSeq) return
        lastRollSeqRef.current = newestSeq

        // On the first load (lastSeq is null) old rolls are not replayed
        const missed = lastSeq === null ? [] : rolls.filter((r) => r.seq > lastSeq)
        if (missed.length > 0 && missed.length <= MAX_REPLAYED_ROLLS) {
          busyRef.current = true // Sync set
          setBusy(true)

          for (const roll of missed) {
            setGameState((s) => s ? { ...s, current_turn: roll.player_id } : s)
            setDiceValue(roll.value)
            await animateRoll(roll.player_id, roll.from_position, roll.value, roll.to_position)
            if (stopped) return
            setGameState((s) => s ? withPosition(s, roll.player_id, roll.to_position) : s)
            setVisualState({ type: 'idle' })
          }
        }

        setGameState(activeGame)
        if (activeGame.winner) {
          const winName = activeGame.player_statuses[activeGame.winner]?.name || `Player ${activeGame.winner.slice(0, 4)}`
          const won = activeGame.winner === playerId
          setWinner(won ? 'You' : winName)
          // Reloading an already finished game doesn't count again
          if (lastSeq !== null) reportFinish(won, activeGame.player_size)
        }
        busyRef.current = false // Sync set
        setBusy(false)
      } catch (err) {
        if (isGameGone(err)) {
          stopped = true
          setExpired(true)
        } else {
          console.error("Polling error:", err)
        }
      }
    }

    poll() // Initial fetch
    const interval = setInterval(poll, POLL_MS)
    return () => {
      stopped = true
      clearInterval(interval)
    }
  }, [gameId, playerId, token, animateRoll, reportFinish, showNewReactions])

  // Count each round once, when it starts or is first opened
  const started = gameState?.game_started ?? false
  const currentRound = gameState?.round ?? 1
  const playerTotal = gameState?.player_size ?? 0
  useEffect(() => {
    if (!started || !gameId || !playerId) return
    const key = `snl_started_${gameId}_${playerId}_${currentRound}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    trackEvent('game_started', { mode: 'online', players: playerTotal })
  }, [started, currentRound, playerTotal, gameId, playerId])

  useEffect(() => {
    if (winner) soundManager.play('win')
  }, [winner])

  // Select stable random loser quote once when winner is declared
  useEffect(() => {
    if (winner && winner !== 'You' && !loserQuote) {
      const randomQuote = LOSER_QUOTES[Math.floor(Math.random() * LOSER_QUOTES.length)]
      setLoserQuote(randomQuote)
    }
  }, [winner, loserQuote])

  const handleSlideDone = useCallback(() => {
    slideResolveRef.current?.()
    slideResolveRef.current = null
  }, [])

  const enterRoom = async (roomId: string) => {
    const { game } = await apiJoinGame(roomId, onlineName.trim())
    savePlayerToken(roomId, game.player_id, game.token ?? '')
    router.replace(`/play/online?game_id=${roomId}&player_id=${game.player_id}`)
  }

  const handleHost = async ({ players, isPublic, quickStart }: RoomSettings) => {
    if (!onlineName.trim()) {
      setErrorMsg('Please enter your nickname.')
      return
    }
    setErrorMsg(null)
    setJoining(true)
    try {
      const { game_id } = await apiStartGame(players, isPublic, quickStart)
      await enterRoom(game_id)
      trackEvent('room_created', { players, visibility: isPublic ? 'public' : 'private' })
    } catch (err) {
      setErrorMsg((err instanceof Error && err.message) || 'We could not create the room. Please try again.')
    } finally {
      setJoining(false)
    }
  }

  const handleJoin = async (code: string, source: 'code' | 'link' | 'open_list') => {
    if (!onlineName.trim()) {
      setErrorMsg('Please enter your nickname.')
      return
    }
    if (!code.trim()) return
    setErrorMsg(null)
    setJoining(true)
    try {
      await enterRoom(code.trim().toLowerCase())
      trackEvent('room_joined', { source })
    } catch (err) {
      setErrorMsg((err instanceof Error && err.message) || 'We could not join that room. Please try again.')
    } finally {
      setJoining(false)
    }
  }

  const leaveRoom = () => {
    // Don't make the player wait: if this fails, the server drops them after a while
    if (gameId && token) apiLeaveGame(gameId, token).catch(() => {})
  }

  const handleLeaveWaiting = () => {
    leaveRoom()
    trackEvent('room_left_waiting', { next: 'menu' })
    router.push('/')
  }

  const handleRematch = async () => {
    if (!gameId) return
    setRematchAsked(true)
    setErrorMsg(null)
    trackEvent('rematch', { mode: 'online' })
    try {
      await requestRematch(gameId, token)
    } catch (err) {
      setRematchAsked(false)
      if (isGameGone(err)) setExpired(true)
      else setErrorMsg('Could not ask for a rematch. Please try again.')
    }
  }

  const handleReact = (key: ReactionKey) => {
    if (!gameId || !gameState || !playerId) return
    const seat = Object.keys(gameState.player_statuses).indexOf(playerId)
    showReaction({ playerId: Math.max(0, seat) as 0 | 1 | 2 | 3, name: 'You', emoji: reactionEmoji(key) ?? '' })
    // Not worth an error message if one emoji gets lost
    sendReaction(gameId, token, key).catch(() => {})
  }

  const handleHomeAfterGame = () => {
    // So the others aren't left waiting for this player's rematch
    leaveRoom()
    router.push('/')
  }

  const handlePlayBot = () => {
    // Without a seat (an unused invite) or a room there is nothing to leave
    if (gameId && !expired) {
      leaveRoom()
      trackEvent('room_left_waiting', { next: 'computer' })
    }
    saveGameState(createBotGame())
    trackEvent('game_started', { mode: 'computer', players: 2 })
    router.push('/play/offline')
  }

  const handleLeaveGame = () => {
    if (!window.confirm("Leave this game? You won't be able to rejoin.")) return
    leaveRoom()
    router.push('/')
  }

  // Triggered when clicking dice — calls backend to throw the dice
  const handleRoll = useCallback(async () => {
    if (busyRef.current || !gameId || !playerId || !gameState) return
    busyRef.current = true // Sync set
    setBusy(true)
    setDiceRolling(true)
    setErrorMsg(null)

    const startTime = Date.now()
    try {
      const res = await apiThrowDice(gameId, playerId, token)
      
      const elapsed = Date.now() - startTime
      if (elapsed < 1000) {
        await wait(1000 - elapsed)
      }

      const rollVal = res.game.value
      const targetPos = res.game.position
      const nextTurnPlayer = res.game.turn

      // Show exact API value
      setDiceValue(rollVal)
      setDiceRolling(false)

      if (res.game.seq !== undefined) lastRollSeqRef.current = res.game.seq

      const oldPos = gameState.player_statuses[playerId]?.position ?? 0
      await animateRoll(playerId, oldPos, rollVal, targetPos)
      setVisualState({ type: 'idle' })

      // Settle turn and position locally so indicator updates gracefully
      setGameState((s) => {
        if (!s) return s
        // Map the 1-based index (e.g. "2") returned by the server back to player UUID
        const playerUuids = Object.keys(s.player_statuses)
        const nextTurnIdx = parseInt(nextTurnPlayer) - 1
        const nextTurnUuid = playerUuids[nextTurnIdx] || s.current_turn

        const moved = withPosition(s, playerId, targetPos)
        if (targetPos !== 100) return { ...moved, current_turn: nextTurnUuid }

        const me = moved.player_statuses[playerId]
        return {
          ...moved,
          winner: playerId,
          player_statuses: { ...moved.player_statuses, [playerId]: { ...me, wins: (me.wins ?? 0) + 1 } },
        }
      })

      if (targetPos === 100) {
        setWinner("You")
        reportFinish(true, gameState.player_size)
      }
    } catch (err: any) {
      setDiceRolling(false)
      setErrorMsg(err.message || "Failed executing movement.")
    } finally {
      busyRef.current = false // Sync set
      setBusy(false)
    }
  }, [gameId, playerId, token, gameState, animateRoll, reportFinish])

  // Opened from a friend's invite link
  if (invitedTo && !playerId) {
    return (
      <LobbyShell title="You’re invited to play" intro={`Snake & Ladder, room ${invitedTo}`}>
        <form onSubmit={(e) => { e.preventDefault(); handleJoin(invitedTo, 'link') }} className="space-y-8">
          <div>
            <label htmlFor="invite-name" className={LABEL}>Your nickname</label>
            <input
              id="invite-name"
              type="text"
              required
              maxLength={15}
              value={onlineName}
              onChange={(e) => setOnlineName(e.target.value)}
              className={FIELD}
            />
          </div>
          {errorMsg && <ErrorNote>{errorMsg}</ErrorNote>}
          <div className="space-y-4">
            <GamingButton type="submit" disabled={joining} size="xl" className="w-full">
              {joining ? 'Joining...' : 'Join game'}
            </GamingButton>
            <GamingButton onClick={handlePlayBot} theme="secondary" className="w-full">Play a bot instead</GamingButton>
          </div>
        </form>
      </LobbyShell>
    )
  }

  if (!gameId || !playerId) {
    return (
      <OnlineLobby
        name={onlineName}
        onNameChange={setOnlineName}
        onHost={handleHost}
        onJoin={handleJoin}
        onPlayBot={handlePlayBot}
        busy={joining}
        error={errorMsg}
      />
    )
  }

  if (expired && !winner) {
    return (
      <LobbyShell
        title="This room has closed"
        intro="Rooms close after 5 minutes without any players. If you were away, the others may have started a rematch without you."
      >
        <div className="space-y-4">
          <GamingButton onClick={handlePlayBot} className="w-full">Play a bot</GamingButton>
          <GamingButton onClick={() => router.push('/')} theme="secondary" className="w-full">Back to home</GamingButton>
        </div>
      </LobbyShell>
    )
  }

  // Not everyone is here yet
  if (gameState && !gameState.game_started) {
    const joined = Object.values(gameState.player_statuses)
    return (
      <LobbyShell title="Waiting for players" intro="Send the link to your friends. The game starts by itself when the room is full.">
        <div className="space-y-10">
          <div>
            <InviteShare gameId={gameId} />
            <p className="mt-5 text-base text-secondary-300">
              Or give them this code:{' '}
              <code className="select-all break-all font-mono text-lg font-bold text-board-400">{gameId}</code>
            </p>
          </div>
          <div>
            <h2 className="mb-4 text-base font-bold" aria-live="polite">{joined.length} of {gameState.player_size} players are here</h2>
            <ul className="list-none space-y-4 p-0">
              {Array.from({ length: gameState.player_size }, (_, i) => (
                <li key={i} className={`flex items-center gap-3 text-base ${joined[i] ? '' : 'text-secondary-500'}`}>
                  {joined[i] ? <PlayerToken playerId={i as 0 | 1 | 2 | 3} size={32} /> : <span className="h-8 w-8" />}
                  {joined[i]?.name ?? 'Free seat'}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-4">
            <GamingButton onClick={handlePlayBot} theme="secondary" className="w-full">Play a bot instead</GamingButton>
            <GamingButton onClick={handleLeaveWaiting} theme="secondary" className="w-full">Leave room</GamingButton>
          </div>
        </div>
      </LobbyShell>
    )
  }

  if (!gameState) return <LobbyShell title="Connecting..." />

  const isMyTurn = gameState.current_turn === playerId
  const myStatus = gameState.player_statuses[playerId]
  const currentPos = myStatus ? myStatus.position : 0
  // The last player standing wins without having reached cell 100
  // Everyone who could still play another game
  const staying = Object.values(gameState.player_statuses).filter((p) => !p.has_left)
  const othersReady = staying.filter((p) => p.wants_rematch && p !== myStatus)
  const rematchOver = expired || staying.length < 2
  const wonByOthersLeaving = !!gameState.winner && gameState.player_statuses[gameState.winner]?.position !== 100

  // Format data for standard UI components
  const formatPlayers = Object.keys(gameState.player_statuses).map((pid, idx) => {
    const status = gameState.player_statuses[pid]
    const rawName = status.name || `Player ${pid.slice(0, 4)}`
    const suffix = pid === playerId ? ' (You)' : status.has_left ? ' (left)' : ''
    return {
      id: idx as 0 | 1 | 2 | 3,
      name: rawName + suffix
    }
  })

  const activePlayerIndex = Object.keys(gameState.player_statuses).indexOf(gameState.current_turn)
  const activePlayerUuid = gameState.current_turn
  const activePlayerName = gameState.player_statuses[activePlayerUuid]?.name || `Player ${activePlayerUuid.slice(0, 4)}`
  const activePlayerObj = {
    id: (activePlayerIndex >= 0 ? activePlayerIndex : 0) as 0 | 1 | 2 | 3,
    name: activePlayerUuid === playerId ? `${activePlayerName} (You)` : activePlayerName
  }

  // Map backend string statuses back to player IDs (0-3 index) for rendering
  const mappedPositions: Record<number, number> = {}
  Object.keys(gameState.player_statuses).forEach((pid, idx) => {
    mappedPositions[idx] = gameState.player_statuses[pid].position
  })

  // Format predictions for turn display
  const predictions: BoardPrediction[] = []
  if (currentPos > 0 && isMyTurn) {
    for (let d = 1; d <= 6; d++) {
      const target = currentPos + d
      if (target <= 100) {
        if (snakeMap[target] !== undefined) {
          predictions.push({
            diceValue: d,
            targetCell: target,
            resolvedCell: snakeMap[target],
            type: 'snake',
          })
        } else if (ladderMap[target] !== undefined) {
          predictions.push({
            diceValue: d,
            targetCell: target,
            resolvedCell: ladderMap[target],
            type: 'ladder',
          })
        }
      }
    }
  }

  const displayPositions: Record<number, number> = { ...mappedPositions }
  if (visualState.type === 'stepping') {
    const idx = Object.keys(gameState.player_statuses).indexOf(visualState.playerId)
    if (idx >= 0) displayPositions[idx] = visualState.pos
  } else if (visualState.type === 'sliding') {
    const idx = Object.keys(gameState.player_statuses).indexOf(visualState.playerId)
    if (idx >= 0) displayPositions[idx] = 0
  }



  return (
    <div className="w-screen h-dvh overflow-hidden p-0 bg-secondary-900 flex flex-col lg:flex-row">
      {/* Lobby Error Banner */}
      {errorMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[1001] px-4 py-3 text-sm bg-secondary-800 border border-primary-500 text-primary-400 rounded-lg font-bold flex items-center gap-2">
          <AlertTriangle size={16} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ── Left/Upper body: Board Container ── */}
      <div className="h-[60%] lg:h-full lg:flex-1 min-h-0 flex flex-col bg-secondary-950">
        {/* Board viewport */}
        <div
          ref={containerRef as React.RefObject<HTMLDivElement>}
          className="flex-1 min-h-0 w-full relative flex items-center justify-center p-4"
        >
          {/* Floating Actions Segmented Group */}
          <div className="flex absolute top-4 left-4 z-50 items-center bg-secondary-900 rounded-lg overflow-hidden select-none">
            <button
              onClick={handleLeaveGame}
              title="Leave game"
              aria-label="Leave game"
              className="flex items-center justify-center p-2.5 text-secondary-300 hover:text-secondary-100 hover:bg-secondary-800/60 cursor-pointer transition-colors border-0 border-r border-secondary-800"
            >
              <Home size={18} strokeWidth={2.5} />
            </button>
            <SoundToggleButton className="flex items-center justify-center p-2.5 text-secondary-300 hover:text-secondary-100 hover:bg-secondary-800/60 cursor-pointer transition-colors border-0" />
          </div>

          <ReactionFeed shown={shownReactions} />

          {/* Board background image */}
          <BoardBackground
            src="/bg.avif"
            containerRef={containerRef as React.RefObject<HTMLDivElement>}
            onRectChange={setGridRect}
          />

          {/* Grid overlay */}
          {gridRect && (
            <BoardGrid
              rect={gridRect}
              positions={displayPositions}
              players={formatPlayers}
              predictions={predictions}
            />
          )}

          {/* Sliding token animations */}
          {visualState.type === 'sliding' && gridRect && (
            <SlidingToken
              playerId={Object.keys(gameState.player_statuses).indexOf(visualState.playerId) as 0 | 1 | 2 | 3}
              fromCell={visualState.fromCell}
              toCell={visualState.toCell}
              rect={gridRect}
              onDone={handleSlideDone}
            />
          )}
        </div>
      </div>

      {/* ── Right/Lower side: Sidebar / Panel ── */}
      <div className="h-[40%] lg:h-full lg:w-80 border-t lg:border-t-0 lg:border-l border-secondary-800 bg-secondary-900 p-4 lg:p-6 select-none shrink-0 overflow-y-auto flex flex-col gap-4 lg:gap-8">
        {!winner && <ReactionBar onReact={handleReact} className="shrink-0 lg:order-last" />}
        <div className="w-full flex-1 grid grid-cols-2 grid-rows-[auto_1fr] lg:flex lg:flex-col gap-x-5 gap-y-4 lg:gap-10">
          {/* Player list (Top Right on mobile, Top on desktop) */}
          <div className="col-start-2 row-start-1 lg:order-1 lg:col-start-auto lg:row-start-auto">
            <PlayerPanel players={formatPlayers} currentPlayerId={activePlayerObj.id} />
          </div>

          {/* Dice thrower (Left on mobile, Middle on desktop) */}
          {!winner && (
            <div className="col-start-1 row-start-1 row-span-2 lg:order-2 lg:col-start-auto lg:row-start-auto lg:row-span-1">
              <DiceRoller
                currentPlayer={activePlayerObj}
                value={diceValue}
                rolling={diceRolling}
                onRoll={handleRoll}
                disabled={busy || !isMyTurn}
              />
              {isMyTurn && (
                <p className="mt-2 text-center text-sm text-secondary-400">
                  You have 60 seconds to roll
                </p>
              )}
            </div>
          )}

          {/* Predictions (Bottom Right on mobile, Bottom on desktop) */}
          {!winner && isMyTurn && (
            <div className="col-start-2 row-start-2 lg:order-3 lg:col-start-auto lg:row-start-auto">
              <PredictionPanel predictions={predictions} />
            </div>
          )}
        </div>
      </div>

      {/* ── Win overlay ── */}
      {winner && (
        <div className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-secondary-900/95 gap-6 select-none p-6 text-center">
          {winner === 'You' ? (
            <>
              <Trophy size={72} className="text-board-500" />
              <h2 className="text-3xl font-bold font-game">
                You win!
              </h2>
              <p className="text-base text-secondary-300">
                {wonByOthersLeaving ? 'Everyone else left the game.' : 'You reached 100 first.'}
              </p>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold font-game">
                Game over
              </h2>
              <p className="text-base text-secondary-300">
                {wonByOthersLeaving ? `${winner} was the last player left.` : `${winner} reached 100 first.`}
              </p>
              {loserQuote && (
                <p className="max-w-xs text-base text-secondary-300">
                  {loserQuote}
                </p>
              )}
            </>
          )}

          <ScoreLine
            players={Object.entries(gameState.player_statuses).map(([pid, p]) => ({
              name: pid === playerId ? 'You' : p.name,
              wins: p.wins ?? 0,
            }))}
          />
          <StatsLine />

          <div className="flex flex-col gap-3 w-full max-w-xs">
            <p aria-live="polite" className="min-h-5 text-sm font-semibold text-secondary-200">
              {rematchOver
                ? (expired ? 'This room has closed.' : 'Nobody else is left for a rematch.')
                : rematchAsked
                  ? 'Waiting for the others to accept...'
                  : othersReady.length > 0 && `${othersReady.map((p) => p.name).join(' and ')} ${othersReady.length > 1 ? 'want' : 'wants'} a rematch!`}
            </p>
            {rematchOver ? (
              <GamingButton onClick={handlePlayBot} size="xl" className="w-full">
                Play a bot
              </GamingButton>
            ) : (
              <>
                <GamingButton onClick={handleRematch} disabled={rematchAsked} size="xl" className="w-full">
                  {rematchAsked ? 'Rematch requested' : 'Rematch'}
                </GamingButton>
                <ReactionBar onReact={handleReact} />
              </>
            )}
            <GamingButton onClick={handleHomeAfterGame} theme="secondary" className="w-full">
              Home
            </GamingButton>
          </div>
        </div>
      )}
    </div>
  )
}

export default function OnlinePlayPage() {
  return (
    <Suspense
      fallback={
        <LobbyShell withGuide title="Snake & Ladder multiplayer" intro="Loading..." />
      }
    >
      <OnlinePlayContent />
    </Suspense>
  )
}
