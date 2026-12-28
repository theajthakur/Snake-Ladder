'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChoiceGroup, FIELD, LABEL } from './FormControls'
import GamingButton from './GamingButton'
import PlayerToken from './PlayerToken'
import QuickStartToggle from './QuickStartToggle'
import { PLAYERS } from '@/app/data/players'
import { createNewGame, saveGameState } from '@/app/_store/gameStore'
import { trackEvent } from '@/lib/analytics'
import { countPlay } from '@/lib/playStats'

// In the order of the token colours
const TEAMS = ['Red team', 'Blue team', 'Green team', 'Yellow team']

/** Names the teams and opens the game in its large layout. */
export default function ClassroomSetup() {
  const router = useRouter()
  const [count, setCount] = useState(2)
  const [names, setNames] = useState(['', '', '', ''])
  const [quickStart, setQuickStart] = useState(true)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const teams = PLAYERS.slice(0, count).map((p, i) => ({ id: p.id, name: names[i].trim() || TEAMS[i] }))
    saveGameState({ ...createNewGame(teams, quickStart), bigScreen: true })
    countPlay('started.classroom')
    trackEvent('game_started', { mode: 'offline', players: count })
    router.push('/play/offline')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 text-secondary-100">
      <ChoiceGroup
        label="Teams"
        value={count}
        onChange={setCount}
        options={[2, 3, 4].map((n) => ({ value: n, label: String(n) }))}
      />
      <div>
        <p className={LABEL}>Team names (optional)</p>
        <div className="space-y-3">
          {PLAYERS.slice(0, count).map((team, i) => (
            <div key={team.id} className="flex items-center gap-3">
              <PlayerToken playerId={team.id} size={32} />
              <input
                type="text"
                aria-label={`Name of team ${i + 1}`}
                maxLength={20}
                value={names[i]}
                placeholder={TEAMS[i]}
                onChange={(e) => setNames(names.map((n, idx) => (idx === i ? e.target.value : n)))}
                className={FIELD}
              />
            </div>
          ))}
        </div>
      </div>
      <QuickStartToggle checked={quickStart} onChange={setQuickStart} />
      <GamingButton type="submit" size="xl" className="w-full">Start the class game</GamingButton>
    </form>
  )
}
