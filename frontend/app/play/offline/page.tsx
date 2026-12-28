'use client'

/**
 * app/play/offline/page.tsx — Offline Game board + dice + animation
 *
 * Animation phases after dice settles:
 *  1. Marker steps cell-by-cell to raw position (180 ms/cell)
 *  2. If snake/ladder: pause → slide to resolved position
 *  3. Commit to gameState with finishRoll
 *
 * VisualState drives all visual overrides:
 *  'idle'     → tokens at gameState.positions
 *  'stepping' → the moving token at an intermediate square
 *  'sliding'  → the moving token travels along a snake or ladder
 */
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  loadGameState,
  saveGameState,
  currentPlayer,
  finishRoll,
  findWinner,
  createRematch,
  createBotGame,
  gameKind,
  type GameState,
} from '@/app/_store/gameStore'
import { resolveCell, snakeMap, ladderMap } from '@/app/data/boardData'

import type { BoardPrediction } from '@/app/_components/board/Board'
import GameRoom from '@/app/_components/GameRoom'
import OfflineLobby from '@/app/_components/OfflineLobby'
import PlayerPanel from '@/app/_components/PlayerPanel'
import DiceRoller from '@/app/_components/DiceRoller'
import PredictionPanel from '@/app/_components/PredictionPanel'
import { soundManager } from '@/app/_utils/sound'
import GamingButton from '@/app/_components/GamingButton'
import { ReactionBar, ReactionFeed, useReactionFeed } from '@/app/_components/Reactions'
import ShareResult from '@/app/_components/ShareResult'
import { ScoreLine, StatsLine } from '@/app/_components/ResultSummary'
import { trackEvent } from '@/lib/analytics'
import { countOpenedShare, countPlay } from '@/lib/playStats'
import { botReaction, thinkTime, type BotMoment } from '@/lib/bots'
import { recordResult } from '@/lib/playerStats'
import { reactionEmoji, type ReactionKey } from '@/lib/reactions'
import { Trophy } from 'lucide-react'


// ── Timing constants ─────────────────────────────────────────────────────────
const STEP_MS = 180   // delay between each stepped cell
const SLIDE_PAUSE_MS = 380   // pause at snake-head / ladder-bottom before slide
const SLIDE_MS = 650   // travel time along a snake or ladder
const SETTLE_MS = 220   // hold at final cell before committing state

const turnCount = (n: number) => `${n} ${n === 1 ? 'turn' : 'turns'}`
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

// ── Visual state ─────────────────────────────────────────────────────────────
type VisualState =
  | { type: 'idle' }
  | { type: 'stepping'; playerId: number; pos: number }
  | { type: 'sliding'; playerId: number; toCell: number }

export default function OfflinePlayPage() {
  const router = useRouter()

  const [gameState, setGameState] = useState<GameState | null>(null)
  const [savedGame, setSavedGame] = useState<GameState | null>(null)
  const [busy, setBusy] = useState(false)
  const [visualState, setVisualState] = useState<VisualState>({ type: 'idle' })
  const [diceValue, setDiceValue] = useState<number>(1)
  const [diceRolling, setDiceRolling] = useState(false)

  // Set by a shared link, which starts a game at once
  const [linkGame, setLinkGame] = useState<GameState | null>(null)

  // Stable refs so async closures read current values without stale captures
  const gsRef = useRef<GameState | null>(null)
  const busyRef = useRef(false)

  useEffect(() => { gsRef.current = gameState }, [gameState])
  useEffect(() => { busyRef.current = busy }, [busy])

  // ── Load ──────────────────────────────────────────────────────────────────
  // A layout effect, so players coming from the menu never see the setup form flash by
  useLayoutEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.has('play')) {
      const beat = Number(params.get('beat'))
      // Our own pages link here too, without this mark
      const fromShare = params.has('beat') || params.has('shared')
      if (fromShare) countOpenedShare('result')
      setLinkGame({ ...createBotGame(), ...(fromShare && { fromShare }), ...(Number.isInteger(beat) && beat > 0 && beat < 1000 && { beat }) })
      return
    }
    const s = loadGameState()
    if (!s) return
    // Opened to set up a new game: offer the saved one instead of jumping into it
    if (params.has('setup')) {
      if (!findWinner(s)) setSavedGame(s)
    } else setGameState(s)
  }, [])

  const hasGame = gameState !== null
  useEffect(() => {
    if (hasGame) soundManager.preload()
  }, [hasGame])

  // ── Persist ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (gameState) saveGameState(gameState)
  }, [gameState])

  // ── Dice rolling sound control ─────────────────────────────────────────────
  useEffect(() => {
    if (diceRolling) {
      soundManager.playDiceRoll()
    } else {
      soundManager.stopDiceRoll()
    }
  }, [diceRolling])

  // ── Reactions (bot games only) ────────────────────────────────────────────
  const { shown: shownReactions, show: showReaction } = useReactionFeed()
  const botTimersRef = useRef(new Set<ReturnType<typeof setTimeout>>())

  useEffect(() => {
    const timers = botTimersRef.current
    return () => timers.forEach(clearTimeout)
  }, [])

  /** Gives the bot a chance to react, in its own style. */
  const notifyBot = useCallback((moment: BotMoment) => {
    const player = gsRef.current?.players.find((p) => p.bot)
    const reaction = player?.bot && botReaction(player.bot, moment)
    if (!player || !reaction) return
    const timer = setTimeout(() => {
      botTimersRef.current.delete(timer)
      showReaction({ playerId: player.id, name: player.name, emoji: reactionEmoji(reaction.key) ?? '' })
    }, reaction.delay)
    botTimersRef.current.add(timer)
  }, [showReaction])

  const handleReact = (key: ReactionKey) => {
    showReaction({ playerId: 0, name: 'You', emoji: reactionEmoji(key) ?? '' })
    notifyBot('rivalReacted')
  }

  // ── Roll handler ──────────────────────────────────────────────────────────
  const handleRoll = useCallback(async () => {
    if (busyRef.current) return
    const state = gsRef.current
    if (!state) return

    setBusy(true)
    setDiceRolling(true)

    // Visual roll animation (800ms fast spin)
    await wait(800)

    const player = currentPlayer(state)
    const pos = state.positions[player.id]
    const isLocked = pos === 0
    const picker = isLocked
      ? () => Math.random() < 1 / 3 ? 6 : (Math.floor(Math.random() * 5) + 1)
      : () => Math.floor(Math.random() * 6) + 1
    const diceVal = Math.min(6, Math.max(1, Math.round(picker()))) as 1 | 2 | 3 | 4 | 5 | 6

    const endRoll = (toCell: number) => setGameState((s) => s ? finishRoll(s, player.id, diceVal, toCell) : s)

    setDiceValue(diceVal)
    setDiceRolling(false)

    // Settle animation (200ms ease-out)
    await wait(200)

    // ── Locked: need 6 to enter ───────────────────────────────────────────
    if (pos === 0) {
      if (diceVal !== 6) {
        await wait(500)
        endRoll(0)
        setBusy(false)
        return
      }
      // Pop-in at cell 1
      soundManager.play('firstSix')
      setVisualState({ type: 'stepping', playerId: player.id, pos: 1 })
      await wait(500)
      setVisualState({ type: 'idle' })
      endRoll(1)
      setBusy(false)
      return
    }

    // ── On board ─────────────────────────────────────────────────────────
    const raw = pos + diceVal
    if (raw > 100) {
      await wait(400)
      endRoll(pos)
      setBusy(false)
      return
    }

    // Step cell-by-cell to raw destination
    for (let p = pos + 1; p <= raw; p++) {
      setVisualState({ type: 'stepping', playerId: player.id, pos: p })
      soundManager.play('step')
      await wait(STEP_MS)
    }

    const resolved = resolveCell(raw)

    if (resolved !== raw) {
      // Pause at snake-head / ladder-bottom so player sees what happened
      await wait(SLIDE_PAUSE_MS)

      // Play ladder or snake sound
      if (resolved > raw) {
        soundManager.play('ladder')
      } else {
        soundManager.play('snake')
      }

      setVisualState({ type: 'sliding', playerId: player.id, toCell: resolved })
      await wait(SLIDE_MS)
      const climbed = resolved > raw
      if (player.bot) notifyBot(climbed ? 'ownLadder' : 'ownSnake')
      else notifyBot(climbed ? 'rivalLadder' : 'rivalSnake')
    }

    // Brief settle pause then commit
    await wait(SETTLE_MS)
    setVisualState({ type: 'idle' })

    if (resolved === 100) {
      soundManager.play('win')
      const againstComputer = state.players.some((p) => p.bot)
      if (againstComputer) {
        recordResult(!player.bot)
        notifyBot(player.bot ? 'won' : 'lost')
      }
      countPlay(`finished.${gameKind(state)}`)
      trackEvent('game_finished', {
        mode: againstComputer ? 'computer' : 'offline',
        players: state.players.length,
        ...(againstComputer && { result: player.bot ? 'lost' as const : 'won' as const }),
      })
    }
    endRoll(resolved)
    setBusy(false)
  }, [notifyBot])   // stable: reads state via refs

  // Reloading a finished game shows the result again instead of playing on
  const winner = gameState ? findWinner(gameState) : undefined

  // ── Bot rolls by itself ───────────────────────────────────────────────────
  useEffect(() => {
    if (!gameState || busy || findWinner(gameState)) return
    const { bot } = currentPlayer(gameState)
    if (!bot) return
    const id = setTimeout(handleRoll, thinkTime(bot))
    return () => clearTimeout(id)
  }, [gameState, busy, handleRoll])

  // ── Another game ──────────────────────────────────────────────────────────
  const openGame = (game: GameState) => {
    // Without ?setup, so reloading the page returns to this game
    window.history.replaceState(null, '', '/play/offline')
    gsRef.current = game
    setGameState(game)
  }

  const startNext = (next: GameState) => {
    const mode = next.players.some((p) => p.bot) ? 'computer' : 'offline'
    countPlay(`started.${gameKind(next)}`)
    trackEvent('game_started', { mode, players: next.players.length })
    // Anything the last opponent was about to send belongs to the finished game
    botTimersRef.current.forEach(clearTimeout)
    botTimersRef.current.clear()
    setDiceValue(1)
    openGame(next)
    notifyBot('start')
  }

  const startNextRef = useRef(startNext)
  useEffect(() => { startNextRef.current = startNext })
  useEffect(() => {
    if (linkGame) startNextRef.current(linkGame)
  }, [linkGame])

  const handleRematch = () => {
    if (!gameState) return
    trackEvent('rematch', { mode: hasBot ? 'computer' : 'offline' })
    startNext(createRematch(gameState))
  }

  const hasBot = !!gameState?.players.some((p) => p.bot)

  // ── Render guards ─────────────────────────────────────────────────────────
  // A shared link is about to start its game
  if (!gameState && linkGame) return null
  if (!gameState) return <OfflineLobby onStart={startNext} onContinue={savedGame ? () => openGame(savedGame) : undefined} />

  const active = currentPlayer(gameState)
  const isLocked = gameState.positions[active.id] === 0

  const winnerTurns = winner && gameState.turns[winner.id]
  const { beat } = gameState
  const resultLine = !winnerTurns ? null
    : !beat || winner.bot ? `${hasBot && !winner.bot ? 'You' : winner.name} won in ${turnCount(winnerTurns)}.`
      : winnerTurns < beat ? `You won in ${turnCount(winnerTurns)} and beat your friend’s ${beat}!`
        : winnerTurns === beat ? `You won in ${turnCount(winnerTurns)}, exactly like your friend.`
          : `You won in ${turnCount(winnerTurns)}. Your friend needed ${beat}.`
  const shareText = !winnerTurns || winner.bot
    ? { text: 'I just lost to a bot at Snake & Ladder. Can you do better?', path: '/play/offline?play=1&shared=1' }
    : {
        text: `${hasBot ? 'I' : winner.name} won Snake & Ladder in ${turnCount(winnerTurns)}. Can you beat that?`,
        path: `/play/offline?play=1&beat=${winnerTurns}`,
      }

  // Calculate predictions for the current player in range [1, 6]
  const currentPos = gameState.positions[active.id]
  const predictions: BoardPrediction[] = []

  if (currentPos > 0) {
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

  // Build display positions from visual state
  const displayPositions: Record<number, number> = { ...gameState.positions }
  if (visualState.type === 'stepping') {
    displayPositions[visualState.playerId] = visualState.pos
  } else if (visualState.type === 'sliding') {
    displayPositions[visualState.playerId] = visualState.toCell
  }



  return (
    <GameRoom
      homeLabel="Home"
      bigScreen={gameState.bigScreen}
      onHome={() => router.push('/')}
      board={{
        positions: displayPositions,
        players: gameState.players,
        predictions,
        moveMs: visualState.type === 'sliding' ? SLIDE_MS : undefined,
      }}
      feed={<ReactionFeed shown={shownReactions} />}
      panel={<>
        {hasBot && !winner && <ReactionBar onReact={handleReact} className="shrink-0 lg:order-last" />}
        <div className="w-full flex-1 grid grid-cols-2 grid-rows-[auto_1fr] lg:flex lg:flex-col gap-x-5 gap-y-4 lg:gap-10">
          {/* Player list (Top Right on mobile, Top on desktop) */}
          <div className="col-start-2 row-start-1 lg:order-1 lg:col-start-auto lg:row-start-auto">
            <PlayerPanel players={gameState.players} currentPlayerId={active.id} big={gameState.bigScreen} />
            {gameState.beat && !winner && (
              <p className="mt-3 px-2 text-sm text-secondary-300 lg:text-base">
                Your friend won in {gameState.beat} turns. You’re on turn {(gameState.turns[0] ?? 0) + (gameState.extraRoll || active.bot ? 0 : 1)}.
              </p>
            )}
          </div>

          {/* Dice thrower (Left on mobile, Middle on desktop) */}
          {!winner && (
            <div className="col-start-1 row-start-1 row-span-2 lg:order-2 lg:col-start-auto lg:row-start-auto lg:row-span-1">
              <DiceRoller
                currentPlayer={active}
                value={diceValue}
                rolling={diceRolling}
                onRoll={handleRoll}
                big={gameState.bigScreen}
                extraRoll={busy ? !diceRolling && diceValue === 6 : gameState.extraRoll}
                disabled={busy || !!active.bot}
              />
            </div>
          )}

          {/* Predictions (Bottom Right on mobile, Bottom on desktop) */}
          {!winner && (
            <div className="col-start-2 row-start-2 lg:order-3 lg:col-start-auto lg:row-start-auto">
              <PredictionPanel predictions={predictions} big={gameState.bigScreen} />
            </div>
          )}
        </div>
      </>}
    >
      {/* ── Win overlay ── */}
      {winner && (
        <div className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-secondary-900/95 gap-6 select-none p-6 text-center">
          <Trophy size={64} className="text-board-500" />
          <h2 className="text-3xl font-bold text-center font-game">
            {hasBot && !winner.bot ? 'You win!' : `${winner.name} wins!`}
          </h2>
          {resultLine && <p className="max-w-sm text-lg text-secondary-100">{resultLine}</p>}
          {gameState.players.length > 1 && (
            <ScoreLine players={gameState.players.map((p) => ({ name: p.name, wins: gameState.wins[p.id] ?? 0 }))} />
          )}
          {hasBot && <StatsLine />}
          <div className="flex flex-col gap-2.5 w-full max-w-xs mt-2">
            <GamingButton onClick={handleRematch} size="xl" className="w-full">
              Rematch
            </GamingButton>
            {!gameState.bigScreen && <ShareResult {...shareText} mode={hasBot ? 'computer' : 'offline'} />}
            {hasBot && (
              <GamingButton onClick={() => startNext(createBotGame())} theme="secondary" className="w-full">
                New opponent
              </GamingButton>
            )}
            <GamingButton onClick={() => router.push('/')} theme="secondary" className="w-full">
              Home
            </GamingButton>
          </div>
        </div>
      )}
    </GameRoom>
  )
}
