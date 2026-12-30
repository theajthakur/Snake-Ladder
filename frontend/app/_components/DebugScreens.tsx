'use client'

/** Finish screens with sample data. Only loaded with MODE=DEV, see DebugMode.tsx. */
import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { parseAsBoolean, parseAsNumberLiteral, parseAsStringLiteral, useQueryStates } from 'nuqs'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import type { GamePlayer, GameState as OfflineState } from '@/app/_store/gameStore'
import type { GameState as OnlineState } from '@/lib/game'
import ChallengeResult from './ChallengeResult'
import type { DebugScreen } from './DebugMode'
import OfflineResult from './OfflineResult'
import OnlineResult from './OnlineResult'

const RESULTS = ['won', 'lost'] as const
const OPPONENTS = ['bot', 'people'] as const
const PLAYERS = [2, 3, 4] as const
const NAMES = ['Asha', 'Pickle', 'Ravi', 'Meera']

const PARAMS = {
  is_completed: parseAsBoolean.withDefault(false),
  result: parseAsStringLiteral(RESULTS).withDefault('won'),
  opponent: parseAsStringLiteral(OPPONENTS).withDefault('bot'),
  players: parseAsNumberLiteral(PLAYERS).withDefault(2),
}

function offlineGame(won: boolean, againstBot: boolean, size: number): { game: OfflineState; winner: GamePlayer } {
  const players: GamePlayer[] = againstBot
    ? [{ id: 0, name: 'You' }, { id: 1, name: 'Pickle', bot: { name: 'Pickle', style: 'friendly', talk: 0, pace: [500, 1000] } }]
    : NAMES.slice(0, size).map((name, id) => ({ id: id as GamePlayer['id'], name }))
  const winner = players[won ? 0 : 1]
  return {
    winner,
    game: {
      players,
      currentPlayerIndex: winner.id,
      positions: Object.fromEntries(players.map((p) => [p.id, p === winner ? 100 : 88])),
      wins: { [winner.id]: 1 },
      quickStart: true,
      turns: { [winner.id]: 19 },
      extraRoll: false,
    },
  }
}

function onlineGame(won: boolean, size: number): OnlineState {
  const winner = won ? '0' : '1'
  return {
    game_id: 'debug',
    player_statuses: Object.fromEntries(NAMES.slice(0, size).map((name, i) => {
      const id = String(i)
      const isWinner = id === winner
      return [id, { player_id: id, name, position: isWinner ? 100 : 88, turn_count: 19, is_winner: isWinner, is_activated: true, wins: isWinner ? 1 : 0 }]
    })),
    current_turn: winner,
    player_size: size,
    game_started: true,
    winner,
    last_roll_value: 4,
    last_roll_player: winner,
  }
}

function Choice<T extends string | number>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <label className="flex items-center justify-between gap-4">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(options.find((o) => String(o) === e.target.value) ?? value)}
        className="min-h-9 rounded border border-secondary-600 bg-secondary-900 px-2 text-white"
      >
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  )
}

function Screens({ screen, children }: { screen: DebugScreen; children: React.ReactNode }) {
  const router = useRouter()
  const [params, setParams] = useQueryStates(PARAMS)
  const [rematchAsked, setRematchAsked] = useState(false)
  const { is_completed: completed, result, opponent, players } = params
  const won = result === 'won'
  const close = () => { setParams({ is_completed: null }) }
  const goHome = () => router.push('/')

  let finish: React.ReactNode
  if (screen === 'offline') {
    finish = <OfflineResult {...offlineGame(won, opponent === 'bot', players)} onRematch={close} onNewOpponent={close} onHome={goHome} />
  } else if (screen === 'online') {
    finish = (
      <OnlineResult
        game={onlineGame(won, players)}
        playerId="0"
        winner={won ? 'You' : NAMES[1]}
        expired={false}
        rematchAsked={rematchAsked}
        loserQuote="Better luck next time. Keep climbing."
        onRematch={() => setRematchAsked(true)}
        onReact={() => {}}
        onPlayBot={close}
        onHome={goHome}
      />
    )
  } else {
    finish = (
      <ChallengeResult
        challenge={{
          day: '2026-01-01', min_guess: 5, max_guess: 60, guess: 24, turns: 24, rolls: [],
          closer_than: won ? 92 : 31, streak: 3, best_streak: 5, played: 8,
        }}
        guess={won ? 24 : 33}
        turns={24}
        onReplay={close}
      />
    )
  }

  return (
    <>
      {completed ? <React.Fragment key={`${result}-${opponent}-${players}`}>{finish}</React.Fragment> : children}
      <details className="fixed bottom-3 left-3 z-[1100] rounded-lg border border-board-500 bg-secondary-950 text-sm text-white">
        <summary className="cursor-pointer px-3 py-2 font-bold text-board-500">Debug</summary>
        <div className="space-y-3 px-3 pb-3">
          <label className="flex items-center justify-between gap-4">
            Finish screen
            <input
              type="checkbox"
              checked={completed}
              onChange={(e) => { setParams({ is_completed: e.target.checked || null }) }}
              className="size-5 accent-board-500"
            />
          </label>
          <Choice label="Result" options={RESULTS} value={result} onChange={(v) => { setParams({ result: v }) }} />
          {screen === 'offline' && (
            <Choice label="Against" options={OPPONENTS} value={opponent} onChange={(v) => { setParams({ opponent: v }) }} />
          )}
          {(screen === 'online' || (screen === 'offline' && opponent === 'people')) && (
            <Choice label="Players" options={PLAYERS} value={players} onChange={(v) => { setParams({ players: v }) }} />
          )}
        </div>
      </details>
    </>
  )
}

export default function DebugScreens(props: { screen: DebugScreen; children: React.ReactNode }) {
  return <NuqsAdapter><Screens {...props} /></NuqsAdapter>
}
