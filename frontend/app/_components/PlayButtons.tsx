'use client'

import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bot, Smartphone, Users } from 'lucide-react'
import DailyLink from './DailyLink'
import GamingButton, { buttonClass } from './GamingButton'
import { createBotGame, saveGameState } from '@/app/_store/gameStore'
import { trackEvent } from '@/lib/analytics'
import { countPlay } from '@/lib/playStats'

/** The three ways into a game, on the home page. */
export default function PlayButtons() {
  const router = useRouter()

  const handlePlayComputer = () => {
    saveGameState(createBotGame())
    countPlay('started.computer')
    trackEvent('game_started', { mode: 'computer', players: 2 })
    router.push('/play/offline')
  }

  return (
    <div className="w-full max-w-md">
      <Link href="/play/online" className={`${buttonClass('primary', 'xl')} w-full`}>
        <Users size={22} aria-hidden="true" className="max-[359px]:hidden" />Play online with friends
      </Link>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <GamingButton onClick={handlePlayComputer} theme="secondary" className="px-2!">
          <Bot size={20} aria-hidden="true" className="max-[359px]:hidden" />vs Computer
        </GamingButton>
        {/* setup=1 opens the setup form even if an unfinished game is saved */}
        <Link href="/play/offline?setup=1" rel="nofollow" className={`${buttonClass('secondary')} px-2!`}>
          <Smartphone size={20} aria-hidden="true" className="max-[359px]:hidden" />This device
        </Link>
      </div>
      <DailyLink />
    </div>
  )
}
