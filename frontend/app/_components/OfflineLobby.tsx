'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import GamingButton from './GamingButton'
import OfflineSetup from './OfflineSetup'
import { PLAYERS } from '@/app/data/players'
import { createBotGame, createNewGame, type GameState } from '@/app/_store/gameStore'

/** Sets up a game for people who open the offline page without one. */
export default function OfflineLobby({ onStart }: { onStart: (game: GameState) => void }) {
  const router = useRouter()
  const [count, setCount] = useState(2)
  const [names, setNames] = useState(['', '', '', ''])
  const [quickStart, setQuickStart] = useState(true)

  const launch = () =>
    onStart(createNewGame(PLAYERS.slice(0, count).map((p, i) => ({
      id: i as 0 | 1 | 2 | 3,
      name: names[i].trim() || p.name,
    })), quickStart))

  return (
    <div data-lobby className="flex min-h-screen w-full items-center justify-center bg-secondary-900 p-4 text-secondary-100">
      <div className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-secondary-700 bg-secondary-800 p-6 sm:p-8">
        <OfflineSetup
          title="Snake & Ladder Offline"
          selectedCount={count}
          setSelectedCount={setCount}
          names={names}
          setName={(idx, value) => setNames((prev) => prev.map((n, i) => (i === idx ? value : n)))}
          handleSkipAll={() => setNames(['', '', '', ''])}
          handleLaunch={launch}
          quickStart={quickStart}
          setQuickStart={setQuickStart}
          onBack={() => router.push('/')}
        />
        <GamingButton onClick={() => onStart(createBotGame())} theme="golden" size="lg" className="w-full">
          Play a Bot Instead
        </GamingButton>
      </div>
    </div>
  )
}
