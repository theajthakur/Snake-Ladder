'use client'

import React, { useState } from 'react'
import { buttonClass } from './GamingButton'
import { ladderMap, snakeMap } from '@/app/data/boardData'
import { simulateGame } from '@/lib/boardOdds'

const GAMES = 10_000
const BAR_WIDTH = 20
const BARS = 8
const JUMPS = { ...snakeMap, ...ladderMap }

interface Result {
  players: number
  average: number
  shortest: number
  longest: number
  /** Share of games per 20-round range, the last one being "and more" */
  shares: number[]
}

function run(players: number): Result {
  const lengths = Array.from({ length: GAMES }, () => simulateGame(players, JUMPS))
  const shares = new Array<number>(BARS).fill(0)
  let sum = 0
  let shortest = Infinity
  let longest = 0
  for (const n of lengths) {
    sum += n
    shortest = Math.min(shortest, n)
    longest = Math.max(longest, n)
    shares[Math.min(BARS - 1, Math.floor((n - 1) / BAR_WIDTH))] += 1 / GAMES
  }
  return { players, average: sum / GAMES, shortest, longest, shares }
}

/** Plays 10,000 games in the browser, so readers can check the article's numbers. */
export default function OddsSimulator() {
  const [players, setPlayers] = useState(2)
  const [result, setResult] = useState<Result | null>(null)
  const highest = result ? Math.max(...result.shares) : 1

  return (
    <div className="border-y border-line py-8">
      <div className="flex flex-wrap items-end gap-4">
        <label className="text-base font-bold">
          <span className="mb-1.5 block">Players</span>
          <select
            value={players}
            onChange={(e) => setPlayers(Number(e.target.value))}
            className="min-h-12 rounded-lg border border-ink-muted bg-panel px-4 text-base"
          >
            {[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <button
          type="button"
          onClick={() => setResult(run(players))}
          className={buttonClass()}
        >
          Play 10,000 games
        </button>
      </div>

      <div aria-live="polite">
        {result && (
          <>
            <p className="mb-6 mt-8 text-lg leading-relaxed">
              With {result.players} {result.players === 1 ? 'player' : 'players'}, a game took{' '}
              <strong>{result.average.toFixed(1)} rounds on average</strong>.
              The shortest took {result.shortest} and the longest {result.longest}.
            </p>
            <table className="w-full border-collapse text-base">
              <caption className="pb-3 text-left text-base text-ink-muted">Share of games by length, in rounds</caption>
              <tbody>
                {result.shares.map((share, i) => (
                  <tr key={i}>
                    <th scope="row" className="w-28 py-1 pr-3 text-right font-normal tabular-nums">
                      {i * BAR_WIDTH + 1} {i === BARS - 1 ? 'or more' : `to ${(i + 1) * BAR_WIDTH}`}
                    </th>
                    <td className="py-1">
                      <div className="flex items-center gap-2">
                        <div className="h-5 bg-link" style={{ width: `${(share / highest) * 80}%` }} />
                        <span className="tabular-nums">{(share * 100).toFixed(share < 0.01 ? 1 : 0)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  )
}
