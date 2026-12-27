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
import QuickStartToggle from '@/app/_components/QuickStartToggle'
import { ReactionBar, ReactionFeed, useReactionFeed } from '@/app/_components/Reactions'
import { ScoreLine, StatsLine } from '@/app/_components/ResultSummary'
import { Globe, Dices, AlertTriangle, Trophy, Home, Loader2 } from 'lucide-react'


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

const GAMING_NAMES = [
  'AlphaLobo', 'BetaSnake', 'PixelMax', 'NeoClimber',
  'ApexRoller', 'CyberFang', 'DoomLadder', 'HyperStep',
  'OmegaRider', 'SonicCube', 'Toxico', 'SkyHigh',
  'NovaRacer', 'DeltaDash', 'RogueDie', 'VoltGrip'
]

const LOSER_QUOTES = [
  "Better luck next time! Keep climbing!",
  "Every fall is a chance to climb higher!",
  "The snakes are tricky, but you will conquer them next time!",
  "So close! You'll get them in the next game!",
  "GG! The ladders are waiting for your comeback!",
  "Don't lose heart! The next roll could be your 6!"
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

  const [onlineName, setOnlineName] = useState<string>(() => {
    const randomIdx = Math.floor(Math.random() * GAMING_NAMES.length);
    return GAMING_NAMES[randomIdx];
  })
  const [joinInput, setJoinInput] = useState('')
  const [playerCount, setPlayerCount] = useState<number>(2)
  const [isPublic, setIsPublic] = useState<boolean>(false)
  const [quickStart, setQuickStart] = useState(true)
  // Opened from a friend's link: ask for a name and nothing else
  const [invited, setInvited] = useState(false)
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
      setJoinInput(gid)
      setInvited(true)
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

  useEffect(() => { soundManager.preload() }, [])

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

  // Create Lobby
  const handleHost = async () => {
    if (!onlineName.trim()) {
      setErrorMsg("Please enter your nickname")
      return
    }
    setErrorMsg(null)
    try {
      const gameRes = await apiStartGame(playerCount, isPublic, quickStart)
      const playerRes = await apiJoinGame(gameRes.game_id, onlineName.trim())

      const nextGid = gameRes.game_id
      const nextPid = playerRes.game.player_id

      savePlayerToken(nextGid, nextPid, playerRes.game.token ?? '')

      trackEvent('room_created', { players: playerCount, visibility: isPublic ? 'public' : 'private' })
      router.replace(`/play/online?game_id=${nextGid}&player_id=${nextPid}`)
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to host lobby")
    }
  }

  // Join existing lobby
  const handleJoin = async () => {
    if (!onlineName.trim()) {
      setErrorMsg("Please enter your nickname")
      return
    }
    if (!joinInput.trim()) return
    setErrorMsg(null)
    setJoining(true)
    try {
      const nextGid = joinInput.trim().toLowerCase()
      const playerRes = await apiJoinGame(nextGid, onlineName.trim())
      const nextPid = playerRes.game.player_id

      savePlayerToken(nextGid, nextPid, playerRes.game.token ?? '')

      trackEvent('room_joined', { source: invited ? 'link' : 'code' })
      router.replace(`/play/online?game_id=${nextGid}&player_id=${nextPid}`)
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to join lobby")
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
  if (invited && !playerId) {
    return (
      <div className="flex min-h-screen w-screen items-center justify-center bg-secondary-900 p-4 font-sans text-secondary-100">
        <form
          onSubmit={(e) => { e.preventDefault(); handleJoin() }}
          className="w-full max-w-md bg-secondary-800 border border-secondary-700 rounded-2xl p-8 shadow-sm"
        >
          <div className="text-center mb-6 flex flex-col items-center">
            <Dices size={44} className="text-primary-500 mb-3" />
            <h1 className="text-2xl font-black tracking-tight">You&apos;re invited to play</h1>
            <p className="text-sm text-secondary-400 mt-2">Snake &amp; Ladder, room {joinInput}</p>
          </div>

          {errorMsg && (
            <div role="alert" className="mb-5 p-3 text-xs bg-primary-950/20 border border-primary-800/40 text-primary-400 rounded-lg font-bold flex items-center gap-1.5">
              <AlertTriangle size={12} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <label htmlFor="invite-name" className="block mb-1.5 text-xs font-bold text-secondary-300">
            Your nickname
          </label>
          <input
            id="invite-name"
            type="text"
            maxLength={15}
            value={onlineName}
            onChange={(e) => setOnlineName(e.target.value)}
            className="w-full mb-4 bg-secondary-900 border border-secondary-700 focus:border-secondary-500 rounded-xl px-3.5 py-3 text-base font-semibold outline-none text-white"
          />
          <div className="flex flex-col gap-2.5">
            <GamingButton type="submit" disabled={joining} theme="golden" size="xl" className="w-full">
              {joining ? 'Joining...' : 'Join Game'}
            </GamingButton>
            <GamingButton type="button" onClick={handlePlayBot} theme="classic" size="lg" className="w-full">
              Play a Bot Instead
            </GamingButton>
          </div>
        </form>
      </div>
    )
  }

  // Lobby view before game details are loaded
  if (!gameId || !playerId) {
    return (
      <div data-lobby className="flex min-h-screen w-full items-center justify-center bg-secondary-900 p-4 font-sans text-secondary-100">
        <div className="relative z-10 w-full max-w-md bg-secondary-800 border border-secondary-700 rounded-2xl p-8 shadow-sm">
          <div className="text-center mb-8 flex flex-col items-center">
            <div className="flex justify-center gap-3.5 mb-3 text-primary-500">
              <Globe size={40} />
              <Dices size={40} />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-secondary-100">
              Snake &amp; Ladder Multiplayer
            </h1>
            <p className="text-xs text-secondary-400 mt-2 font-medium">
              Create a room or join a friend’s. No sign-up.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3 text-xs bg-primary-950/20 border border-primary-800/40 text-primary-400 rounded-lg font-bold flex items-center gap-1.5">
              <AlertTriangle size={12} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Nickname input */}
          <div className="mb-6 pb-6 border-b border-secondary-700/50">
            <label className="block mb-1.5 text-[0.6rem] font-bold uppercase text-secondary-500">
              Your Nickname
            </label>
            <input
              type="text"
              maxLength={15}
              value={onlineName}
              onChange={(e) => setOnlineName(e.target.value)}
              placeholder="Enter Nickname"
              className="w-full bg-secondary-900 border border-secondary-700 focus:border-secondary-600 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none text-white animate-pulse-subtle"
            />
          </div>

          {/* Host Setup */}
          <div className="mb-6 pb-6 border-b border-secondary-700/50">
            <h2 className="text-xs font-bold text-secondary-300 uppercase tracking-wide mb-3">
              Host a new game
            </h2>
            <div className="flex gap-2 mb-3">
              {[2, 3, 4].map((count) => (
                <button
                  key={count}
                  onClick={() => setPlayerCount(count)}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg border cursor-pointer ${playerCount === count
                    ? 'border-primary-500 bg-primary-950/20 text-primary-400'
                    : 'border-secondary-700 bg-secondary-900/50 text-secondary-400 hover:border-secondary-600'
                    }`}
                >
                  {count} Players
                </button>
              ))}
            </div>

            {/* Lobby Visibility */}
            <div className="flex gap-2 mb-3">
              <button
                onClick={() => setIsPublic(true)}
                className={`flex-1 py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                  isPublic
                    ? 'border-primary-500 bg-primary-950/20 text-primary-400'
                    : 'border-secondary-700 bg-secondary-900/50 text-secondary-400 hover:border-secondary-600'
                }`}
              >
                Anyone Can Join
              </button>
              <button
                onClick={() => setIsPublic(false)}
                className={`flex-1 py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                  !isPublic
                    ? 'border-primary-500 bg-primary-950/20 text-primary-400'
                    : 'border-secondary-700 bg-secondary-900/50 text-secondary-400 hover:border-secondary-600'
                }`}
              >
                Friends Only
              </button>
            </div>
            <QuickStartToggle checked={quickStart} onChange={setQuickStart} />
            <button
              onClick={handleHost}
              className="w-full py-3 bg-primary-600 hover:bg-primary-500 text-white text-xs font-extrabold tracking-wider rounded-xl cursor-pointer transition-colors border-0"
            >
              Host Session
            </button>
          </div>

          {/* Join Setup */}
          <div>
            <h2 className="text-xs font-bold text-secondary-300 uppercase tracking-wide mb-3">
              Join existing game
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value)}
                placeholder="Enter invite code"
                className="flex-1 bg-secondary-900 border border-secondary-700 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-secondary-600 text-white"
              />
              <button
                onClick={handleJoin}
                className="px-5 bg-secondary-700 hover:bg-secondary-600 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors border-0"
              >
                Join
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (expired && !winner) {
    return (
      <div className="flex min-h-screen w-screen items-center justify-center bg-secondary-900 p-4 font-sans text-secondary-100">
        <div className="w-full max-w-md bg-secondary-800 border border-secondary-700 rounded-2xl p-8 shadow-sm text-center">
          <AlertTriangle className="w-10 h-10 text-primary-500 mx-auto mb-4" />
          <h1 className="text-xl font-black mb-2">This room has closed</h1>
          <p className="text-xs text-secondary-400 mb-6 font-medium">
            Rooms close after 5 minutes without any players. If you were away, the others may have started a rematch without you.
          </p>
          <div className="flex flex-col gap-2.5">
            <GamingButton onClick={() => router.push('/')} theme="primary" className="w-full">
              Back to Home
            </GamingButton>
            <GamingButton onClick={handlePlayBot} theme="classic" size="sm" className="w-full">
              Play a Bot
            </GamingButton>
          </div>
        </div>
      </div>
    )
  }

  // Waiting screen if lobby is not full
  if (gameState && !gameState.game_started) {
    return (
      <div className="flex min-h-screen w-screen items-center justify-center bg-secondary-900 p-4 font-sans text-secondary-100">
        <div className="relative z-10 w-full max-w-md bg-secondary-800 border border-secondary-700 rounded-2xl p-8 shadow-sm text-center">
          <Loader2 className="w-10 h-10 text-primary-500 animate-spin mx-auto mb-4" />
          <h1 className="text-xl font-black mb-2">Waiting for Players...</h1>
          <p className="text-xs text-secondary-400 mb-6 font-medium">
            Lobby limit: {gameState.player_size} players
          </p>

          <div className="bg-secondary-900 p-3.5 border border-secondary-700 rounded-xl mb-6 text-left">
            <span className="text-[0.6rem] font-bold text-secondary-500 uppercase tracking-wider block mb-1">
              Invite Code (Game ID)
            </span>
            <code className="text-xs font-mono font-bold text-primary-400 select-all block break-all">
              {gameId}
            </code>
          </div>

          <div className="mb-6">
            <InviteShare gameId={gameId} />
          </div>

          <div className="text-xs text-secondary-500 font-bold uppercase tracking-wider">
            Connected: {Object.keys(gameState.player_statuses).length} / {gameState.player_size}
          </div>

          <div className="flex gap-2.5 mt-6">
            <GamingButton onClick={handleLeaveWaiting} theme="classic" size="sm" className="flex-1">
              Leave
            </GamingButton>
            <GamingButton onClick={handlePlayBot} theme="classic" size="sm" className="flex-1">
              Play a Bot
            </GamingButton>
          </div>
        </div>
      </div>
    )
  }

  if (!gameState) {
    return (
      <div className="flex min-h-screen w-screen items-center justify-center bg-secondary-900 font-sans text-secondary-400 text-xs italic">
        Connecting to game server...
      </div>
    )
  }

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
    <div className="w-screen h-screen overflow-hidden m-0 p-0 bg-secondary-900 flex flex-col lg:flex-row">
      {/* Lobby Error Banner */}
      {errorMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[1001] p-3 text-xs bg-primary-950 border border-primary-800 text-primary-400 rounded-lg font-bold shadow-md flex items-center gap-1.5">
          <AlertTriangle size={12} className="shrink-0" />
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
          <div className="flex absolute top-4 left-4 z-50 items-center bg-secondary-900 border border-secondary-700 rounded-xl overflow-hidden shadow-sm select-none">
            <button
              onClick={handleLeaveGame}
              title="Leave game"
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
      <div className="h-[40%] lg:h-full lg:w-80 border-t lg:border-t-0 lg:border-l border-secondary-800 bg-secondary-900 p-3 lg:p-4 select-none shrink-0 overflow-y-auto flex flex-col gap-3 lg:gap-4">
        {!winner && <ReactionBar onReact={handleReact} className="shrink-0 lg:order-last" />}
        <div className="w-full flex-1 grid grid-cols-2 grid-rows-[auto_1fr] lg:flex lg:flex-col gap-3 lg:gap-4">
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
                <p className="mt-2 text-center text-[0.6rem] text-secondary-500">
                  Roll within 60 seconds or your turn is skipped
                </p>
              )}
            </div>
          )}

          {/* Predictions (Bottom Right on mobile, Bottom on desktop) */}
          {!winner && isMyTurn && (
            <div className="col-start-2 row-start-2 lg:order-3 lg:col-start-auto lg:row-start-auto">
              <PredictionPanel predictions={predictions} activePlayerId={activePlayerObj.id} />
            </div>
          )}
        </div>
      </div>

      {/* ── Win overlay ── */}
      {winner && (
        <div className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-secondary-900/95 gap-5 select-none p-6 text-center">
          {winner === 'You' ? (
            <>
              <Trophy size={72} className="text-[#FFD700] drop-shadow-[0_0_20px_rgba(255,215,0,0.5)] animate-bounce" />
              <h2 className="m-0 text-3xl font-black text-primary-400 font-orbitron tracking-wider uppercase">
                Congratulations!
              </h2>
              <p className="text-secondary-200 text-sm font-bold max-w-sm mt-1">
                {wonByOthersLeaving ? 'Everyone else left, so you win!' : 'You won the game! Master of the board!'}
              </p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-secondary-900 border border-secondary-800 flex items-center justify-center text-secondary-500 mb-2">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h2 className="m-0 text-3xl font-black text-secondary-300 font-orbitron tracking-wider uppercase">
                Game Over
              </h2>
              <p className="text-secondary-100 text-xs font-bold mt-1">
                {wonByOthersLeaving ? `${winner} was the last player left.` : `${winner} reached cell 100 first.`}
              </p>
              {loserQuote && (
                <p className="text-primary-450 text-xs italic font-bold max-w-xs mt-3 bg-secondary-900/60 py-2.5 px-4 rounded-xl border border-secondary-800">
                  "{loserQuote}"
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
            <p aria-live="polite" className="m-0 min-h-5 text-sm font-semibold text-secondary-200">
              {rematchOver
                ? (expired ? 'This room has closed.' : 'Nobody else is left for a rematch.')
                : rematchAsked
                  ? 'Waiting for the others to accept...'
                  : othersReady.length > 0 && `${othersReady.map((p) => p.name).join(' and ')} ${othersReady.length > 1 ? 'want' : 'wants'} a rematch!`}
            </p>
            {rematchOver ? (
              <GamingButton onClick={handlePlayBot} theme="golden" size="xl" className="w-full">
                Play a Bot
              </GamingButton>
            ) : (
              <>
                <GamingButton onClick={handleRematch} disabled={rematchAsked} theme="golden" size="xl" className="w-full">
                  {rematchAsked ? 'Rematch Requested' : 'Rematch'}
                </GamingButton>
                <ReactionBar onReact={handleReact} />
              </>
            )}
            <GamingButton onClick={handleHomeAfterGame} theme="classic" size="lg" className="w-full">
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
        <div data-lobby className="flex min-h-screen w-full flex-col items-center justify-center gap-2 bg-secondary-900 font-sans text-secondary-100">
          <h1 className="m-0 text-2xl font-black tracking-tight">Snake &amp; Ladder Multiplayer</h1>
          <p className="m-0 text-sm text-secondary-400">Loading...</p>
        </div>
      }
    >
      <OnlinePlayContent />
    </Suspense>
  )
}
