'use client'

/**
 * app/play/offline/page.tsx — Offline Game board + dice + animation
 *
 * Animation phases after dice settles:
 *  1. Marker steps cell-by-cell to raw position (180 ms/cell)
 *  2. If snake/ladder: pause → straight-line CSS slide to resolved position
 *  3. Commit to gameState + nextTurn
 *
 * VisualState drives all visual overrides:
 *  'idle'     → grid renders from gameState.positions
 *  'stepping' → grid renders player at intermediate pos
 *  'sliding'  → grid hides player (SlidingToken takes over)
 */
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { ContainRect } from '@/app/_utils/boardGeometry'
import {
  loadGameState,
  saveGameState,
  currentPlayer,
  nextTurn,
  movePlayer,
  findWinner,
  finishGame,
  createRematch,
  createBotGame,
  type GameState,
} from '@/app/_store/gameStore'
import { resolveCell, snakeMap, ladderMap } from '@/app/data/boardData'

import BoardBackground from '@/app/_components/BoardBackground'
import BoardGrid, { type BoardPrediction } from '@/app/_components/BoardGrid'
import OfflineLobby from '@/app/_components/OfflineLobby'
import PlayerPanel from '@/app/_components/PlayerPanel'
import DiceRoller from '@/app/_components/DiceRoller'
import SlidingToken from '@/app/_components/SlidingToken'
import PredictionPanel from '@/app/_components/PredictionPanel'
import { soundManager } from '@/app/_utils/sound'
import SoundToggleButton from '@/app/_components/SoundToggleButton'
import GamingButton from '@/app/_components/GamingButton'
import { ReactionBar, ReactionFeed, useReactionFeed } from '@/app/_components/Reactions'
import { ScoreLine, StatsLine } from '@/app/_components/ResultSummary'
import { trackEvent } from '@/lib/analytics'
import { botReaction, thinkTime, type BotMoment } from '@/lib/bots'
import { recordResult } from '@/lib/playerStats'
import { reactionEmoji, type ReactionKey } from '@/lib/reactions'
import { Trophy, Home } from 'lucide-react'


// ── Timing constants ─────────────────────────────────────────────────────────
const STEP_MS = 180   // delay between each stepped cell
const SLIDE_PAUSE_MS = 380   // pause at snake-head / ladder-bottom before slide
const SETTLE_MS = 220   // hold at final cell before committing state

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

// ── Visual state ─────────────────────────────────────────────────────────────
type VisualState =
  | { type: 'idle' }
  | { type: 'stepping'; playerId: number; pos: number }
  | { type: 'sliding'; playerId: number; fromCell: number; toCell: number }

export default function OfflinePlayPage() {
  const router = useRouter()
  const containerRef = useRef<HTMLDivElement>(null)

  const [gridRect, setGridRect] = useState<ContainRect | null>(null)
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [savedGame, setSavedGame] = useState<GameState | null>(null)
  const [busy, setBusy] = useState(false)
  const [visualState, setVisualState] = useState<VisualState>({ type: 'idle' })
  const [diceValue, setDiceValue] = useState<number>(1)
  const [diceRolling, setDiceRolling] = useState(false)

  // Stable refs so async closures read current values without stale captures
  const gsRef = useRef<GameState | null>(null)
  const busyRef = useRef(false)
  const slideResolveRef = useRef<(() => void) | null>(null)

  useEffect(() => { gsRef.current = gameState }, [gameState])
  useEffect(() => { busyRef.current = busy }, [busy])

  // ── Load ──────────────────────────────────────────────────────────────────
  // A layout effect, so players coming from the menu never see the setup form flash by
  useLayoutEffect(() => {
    const s = loadGameState()
    if (!s) return
    // Opened to set up a new game: offer the saved one instead of jumping into it
    if (new URLSearchParams(window.location.search).has('setup')) {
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

  // ── Slide done callback ───────────────────────────────────────────────────
  const handleSlideDone = useCallback(() => {
    slideResolveRef.current?.()
    slideResolveRef.current = null
  }, [])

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

    setDiceValue(diceVal)
    setDiceRolling(false)

    // Settle animation (200ms ease-out)
    await wait(200)

    // ── Locked: need 6 to enter ───────────────────────────────────────────
    if (pos === 0) {
      if (diceVal !== 6) {
        await wait(500)
        setGameState((s) => s ? nextTurn(s) : s)
        setBusy(false)
        return
      }
      // Pop-in at cell 1
      soundManager.play('firstSix')
      setVisualState({ type: 'stepping', playerId: player.id, pos: 1 })
      await wait(500)
      setVisualState({ type: 'idle' })
      setGameState((s) => s ? nextTurn(movePlayer(s, player.id, 1)) : s)
      setBusy(false)
      return
    }

    // ── On board ─────────────────────────────────────────────────────────
    const raw = pos + diceVal
    if (raw > 100) {
      await wait(400)
      setGameState((s) => s ? nextTurn(s) : s)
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

      // CSS straight-line slide to resolved cell
      await new Promise<void>((resolve) => {
        slideResolveRef.current = resolve
        // 'sliding' hides token from grid — SlidingToken shows it instead
        setVisualState({ type: 'sliding', playerId: player.id, fromCell: raw, toCell: resolved })
      })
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
      setGameState((s) => s ? finishGame(s, player.id) : s)
      trackEvent('game_finished', {
        mode: againstComputer ? 'computer' : 'offline',
        players: state.players.length,
        ...(againstComputer && { result: player.bot ? 'lost' as const : 'won' as const }),
      })
    } else {
      setGameState((s) => s ? nextTurn(movePlayer(s, player.id, resolved)) : s)
    }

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
    trackEvent('game_started', { mode, players: next.players.length })
    // Anything the last opponent was about to send belongs to the finished game
    botTimersRef.current.forEach(clearTimeout)
    botTimersRef.current.clear()
    setDiceValue(1)
    openGame(next)
    notifyBot('start')
  }

  const handleRematch = () => {
    if (!gameState) return
    trackEvent('rematch', { mode: hasBot ? 'computer' : 'offline' })
    startNext(createRematch(gameState))
  }

  const hasBot = !!gameState?.players.some((p) => p.bot)

  // ── Render guards ─────────────────────────────────────────────────────────
  if (!gameState) return <OfflineLobby onStart={startNext} onContinue={savedGame ? () => openGame(savedGame) : undefined} />

  const active = currentPlayer(gameState)
  const isLocked = gameState.positions[active.id] === 0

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
    displayPositions[visualState.playerId] = 0   // hide from grid
  }



  return (
    <div className="w-screen h-dvh overflow-hidden p-0 bg-secondary-900 flex flex-col lg:flex-row">
      {/* ── Left/Upper body: Board Container ── */}
      <div className="h-[60%] lg:h-full lg:flex-1 min-h-0 flex flex-col bg-secondary-950">
        {/* Board viewport */}
        <div
          ref={containerRef}
          className="flex-1 min-h-0 w-full relative flex items-center justify-center p-4"
        >
          {/* Floating Actions Segmented Group */}
          <div className="flex absolute top-4 left-4 z-50 items-center bg-secondary-900 rounded-lg overflow-hidden select-none">
            <button
              onClick={() => router.push('/')}
              title="Home"
              aria-label="Home"
              className="flex items-center justify-center p-2.5 text-secondary-300 hover:text-secondary-100 hover:bg-secondary-800/60 cursor-pointer transition-colors border-0 border-r border-secondary-800"
            >
              <Home size={18} strokeWidth={2.5} />
            </button>
            <SoundToggleButton className="flex items-center justify-center p-2.5 text-secondary-300 hover:text-secondary-100 hover:bg-secondary-800/60 cursor-pointer transition-colors border-0" />
          </div>

          <ReactionFeed shown={shownReactions} />

          {/* Board image */}
          <BoardBackground
            src="/bg.avif"
            containerRef={containerRef}
            onRectChange={setGridRect}
          />

          {/* Grid + stepped tokens */}
          {gridRect && (
            <BoardGrid
              rect={gridRect}
              positions={displayPositions}
              players={gameState.players}
              predictions={predictions}
            />
          )}

          {/* Straight-line slide for snake / ladder */}
          {visualState.type === 'sliding' && gridRect && (
            <SlidingToken
              playerId={visualState.playerId as 0 | 1 | 2 | 3}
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
        {hasBot && !winner && <ReactionBar onReact={handleReact} className="shrink-0 lg:order-last" />}
        <div className="w-full flex-1 grid grid-cols-2 grid-rows-[auto_1fr] lg:flex lg:flex-col gap-x-5 gap-y-4 lg:gap-10">
          {/* Player list (Top Right on mobile, Top on desktop) */}
          <div className="col-start-2 row-start-1 lg:order-1 lg:col-start-auto lg:row-start-auto">
            <PlayerPanel players={gameState.players} currentPlayerId={active.id} />
          </div>

          {/* Dice thrower (Left on mobile, Middle on desktop) */}
          {!winner && (
            <div className="col-start-1 row-start-1 row-span-2 lg:order-2 lg:col-start-auto lg:row-start-auto lg:row-span-1">
              <DiceRoller
                currentPlayer={active}
                value={diceValue}
                rolling={diceRolling}
                onRoll={handleRoll}
                disabled={busy || !!active.bot}
              />
            </div>
          )}

          {/* Predictions (Bottom Right on mobile, Bottom on desktop) */}
          {!winner && (
            <div className="col-start-2 row-start-2 lg:order-3 lg:col-start-auto lg:row-start-auto">
              <PredictionPanel predictions={predictions} />
            </div>
          )}
        </div>
      </div>

      {/* ── Win overlay ── */}
      {winner && (
        <div className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-secondary-900/95 gap-6 select-none p-6 text-center">
          <Trophy size={64} className="text-board-500" />
          <h2 className="text-3xl font-bold text-center font-game">
            {hasBot && !winner.bot ? 'You win!' : `${winner.name} wins!`}
          </h2>
          {gameState.players.length > 1 && (
            <ScoreLine players={gameState.players.map((p) => ({ name: p.name, wins: gameState.wins[p.id] ?? 0 }))} />
          )}
          {hasBot && <StatsLine />}
          <div className="flex flex-col gap-2.5 w-full max-w-xs mt-2">
            <GamingButton onClick={handleRematch} size="xl" className="w-full">
              Rematch
            </GamingButton>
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
    </div>
  )
}
