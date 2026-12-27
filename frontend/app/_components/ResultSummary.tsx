'use client'

import React, { useState } from 'react'
import { loadStats } from '@/lib/playerStats'

/** Games won by each player since they started playing together. */
export function ScoreLine({ players }: { players: { name: string; wins: number }[] }) {
  return (
    <ul aria-label="Score" className="p-0 list-none flex flex-wrap justify-center gap-x-8 gap-y-2">
      {players.map((p, i) => (
        <li
          key={i}
          className="flex items-center gap-3 text-lg"
        >
          <span className="max-w-[140px] truncate text-secondary-300">{p.name}</span>
          <span className="font-bold">{p.wins}</span>
        </li>
      ))}
    </ul>
  )
}

/** The player's own record in this browser. Mount it after the result is saved. */
export function StatsLine() {
  const [stats] = useState(loadStats)
  if (stats.played === 0) return null
  return (
    <p className="text-base text-secondary-300">
      {stats.streak >= 2
        ? `${stats.streak} wins in a row${stats.streak >= stats.bestStreak ? ', your best yet!' : '!'}`
        : `You've won ${stats.won} of ${stats.played} ${stats.played === 1 ? 'game' : 'games'}`}
    </p>
  )
}
