import React from 'react'
import PlayerToken from '@/app/_components/PlayerToken'
import type { GamePlayer } from '@/app/_store/gameStore'

interface PlayerPanelProps {
  players: GamePlayer[]
  currentPlayerId: number
  /** Readable from the back of a classroom */
  big?: boolean
}

/** Everyone in the game, with the current player highlighted. */
export default function PlayerPanel({ players, currentPlayerId, big }: PlayerPanelProps) {
  return (
    <ul aria-label="Players" className="list-none space-y-1 p-0">
      {players.map((player) => {
        const isCurrent = player.id === currentPlayerId
        return (
          <li
            key={player.id}
            aria-current={isCurrent || undefined}
            className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 ${big ? 'text-lg lg:py-2.5 lg:text-3xl' : 'text-sm lg:text-base'} ${
              isCurrent ? 'bg-secondary-800 font-bold text-secondary-100' : 'text-secondary-300'
            }`}
          >
            <PlayerToken playerId={player.id} size={big ? 36 : 24} />
            <span className="min-w-0 truncate">{player.name}</span>
            {/* Players must always be able to tell a bot from a person */}
            {player.bot && <span className="font-normal text-secondary-400">(bot)</span>}
          </li>
        )
      })}
    </ul>
  )
}
