'use client'

import React, { useState } from 'react'
import { loadStats } from '@/lib/playerStats'

/** Games won by each player since they started playing together. */
export function ScoreLine({ players }: { players: { name: string; wins: number }[] }) {
  return (
    <ul aria-label="Score" className="m-0 p-0 list-none flex flex-wrap justify-center gap-2.5">
      {players.map((p, i) => (
        <li
          key={i}
          className="flex items-center gap-2.5 bg-secondary-800 border border-secondary-700 rounded-xl px-4 py-2"
        >
          <span className="text-sm font-bold text-secondary-200 max-w-[130px] truncate">{p.name}</span>
          <span className="text-2xl font-black text-white leading-none">{p.wins}</span>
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
    <p className="m-0 text-sm font-semibold text-secondary-300">
      {stats.streak >= 2
        ? `${stats.streak} wins in a row${stats.streak >= stats.bestStreak ? ', your best yet!' : '!'}`
        : `You've won ${stats.won} of ${stats.played} ${stats.played === 1 ? 'game' : 'games'}`}
    </p>
  )
}
