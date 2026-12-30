'use client'

import React, { useState } from 'react'
import { loadStats } from '@/lib/playerStats'

/** Games won by each player since they started playing together. */
export function ScoreLine({ players }: { players: { name: string; wins: number; highlight?: boolean }[] }) {
  return (
    <ul aria-label="Score" className="grid w-full list-none grid-cols-2 gap-3 p-0">
      {players.map((p, i) => (
        <li
          key={i}
          className={`flex min-w-0 flex-col items-center rounded-xl border bg-[#1f2739] px-3 py-2 text-center ${
            p.highlight ? 'border-board-500' : 'border-[#2a3347]'
          }`}
        >
          <span className="max-w-full truncate text-sm text-secondary-300">{p.name}</span>
          <span className="text-2xl font-bold leading-tight tabular-nums">{p.wins}</span>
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
    <p className="text-sm text-secondary-400">
      {stats.streak >= 2
        ? `${stats.streak} wins in a row${stats.streak >= stats.bestStreak ? ', your best yet!' : '!'}`
        : `You’ve won ${stats.won} of ${stats.played} ${stats.played === 1 ? 'game' : 'games'}`}
    </p>
  )
}
