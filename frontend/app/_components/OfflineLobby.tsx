'use client'

import React, { useState } from 'react'
import { ChoiceGroup, FIELD, LABEL } from './FormControls'
import GamingButton from './GamingButton'
import { ComputerSwitch, OnlineSwitch } from './LobbyBar'
import LobbyShell from './LobbyShell'
import PlayerToken from './PlayerToken'
import QuickStartToggle from './QuickStartToggle'
import { PLAYERS } from '@/app/data/players'
import { createBotGame, createNewGame, type GameState } from '@/app/_store/gameStore'

interface OfflineLobbyProps {
  onStart: (game: GameState) => void
  /** Set when an unfinished game is saved on this device */
  onContinue?: () => void
}

/** Sets up a game on one device. */
export default function OfflineLobby({ onStart, onContinue }: OfflineLobbyProps) {
  const [count, setCount] = useState(2)
  const [names, setNames] = useState(['', '', '', ''])
  const [quickStart, setQuickStart] = useState(true)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onStart(createNewGame(PLAYERS.slice(0, count).map((p, i) => ({
      id: p.id,
      name: names[i].trim() || p.name,
    })), quickStart))
  }

  return (
    <LobbyShell
      withGuide
      back
      switches={<><OnlineSwitch /><ComputerSwitch onClick={() => onStart(createBotGame())} /></>}
      title="Snake & Ladder on one device"
      intro="Everyone shares this screen. Pass it on after every turn."
    >
      {onContinue && (
        <GamingButton onClick={onContinue} theme="secondary" className="mb-10 w-full">Continue your last game</GamingButton>
      )}
      <form onSubmit={handleSubmit} className="space-y-8">
        <ChoiceGroup
          label="Players"
          value={count}
          onChange={setCount}
          options={[1, 2, 3, 4].map((n) => ({ value: n, label: String(n) }))}
        />
        <div>
          <p className={`${LABEL}`}>Names (optional)</p>
          <div className="space-y-3">
            {PLAYERS.slice(0, count).map((player, i) => (
              <div key={player.id} className="flex items-center gap-3">
                <PlayerToken playerId={player.id} size={32} />
                <input
                  type="text"
                  aria-label={`Name of player ${i + 1}`}
                  maxLength={20}
                  value={names[i]}
                  placeholder={player.name}
                  onChange={(e) => setNames(names.map((n, idx) => (idx === i ? e.target.value : n)))}
                  className={FIELD}
                />
              </div>
            ))}
          </div>
        </div>
        <QuickStartToggle checked={quickStart} onChange={setQuickStart} />
        <GamingButton type="submit" size="xl" className="w-full">Start game</GamingButton>
      </form>
    </LobbyShell>
  )
}
