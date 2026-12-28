'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import DailyLink from './DailyLink'
import GamingButton, { buttonClass } from './GamingButton'
import { createBotGame, saveGameState } from '@/app/_store/gameStore'
import { trackEvent } from '@/lib/analytics'
import { countPlay } from '@/lib/playStats'
import { joinWaitingPlayer } from '@/lib/game'
import { randomNickname } from '@/lib/nicknames'
import { savePlayerToken } from '@/lib/playerSession'

/** The three ways into a game, on the home page. */
export default function PlayButtons() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  /** A real opponent if one is waiting, otherwise a bot. */
  const handlePlayNow = async () => {
    setLoading(true)
    const match = await joinWaitingPlayer(randomNickname())
    if (!match) {
      saveGameState(createBotGame())
      countPlay('started.computer')
      trackEvent('game_started', { mode: 'computer', players: 2 })
      router.push('/play/offline')
      return
    }
    const { gameId, player } = match
    savePlayerToken(gameId, player.player_id, player.token ?? '')
    trackEvent('room_joined', { source: 'play_now' })
    router.push(`/play/online?game_id=${gameId}&player_id=${player.player_id}`)
  }

  return (
    <div className="w-full max-w-md">
      <GamingButton onClick={handlePlayNow} disabled={loading} size="xl" className="w-full">
        {loading ? 'Finding a game...' : 'Play now'}
      </GamingButton>
      <p className="mt-3 text-base text-secondary-400">The game starts right away.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link href="/play/online" className={buttonClass('secondary')}>Play with friends</Link>
        {/* setup=1 opens the setup form even if an unfinished game is saved */}
        <Link href="/play/offline?setup=1" rel="nofollow" className={buttonClass('secondary')}>Share one device</Link>
      </div>
      <DailyLink />
    </div>
  )
}
