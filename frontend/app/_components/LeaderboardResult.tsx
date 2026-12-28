'use client'

import React, { useEffect, useState } from 'react'
import { getGameResult, ordinal, type GameResult } from '@/lib/leaderboard'

const turnCount = (n: number) => `${n} ${n === 1 ? 'turn' : 'turns'}`

function winnerMessage({ counted, turns, locked, rank, best_turns, last_turns }: GameResult): string | null {
  if (!counted || turns === null) return null
  const won = `You won in ${turnCount(turns)}.`
  if (locked) return `${won} Your score counts, and today’s leaderboard opens at 5 am India time.`
  const place = rank && ordinal(rank)
  if (place && best_turns === turns) return `${won} You’re ${place} on today’s leaderboard!`
  if (place) return `${won} Your best today is still ${best_turns}, in ${place} place.`
  return `${won} Win in fewer than ${last_turns} to reach today’s top 20.`
}

function loserMessage({ locked, first_turns }: GameResult): string {
  if (locked) return 'Win the next one, and see your place when the leaderboard opens at 5 am India time.'
  return `The score to beat today is ${turnCount(first_turns ?? 0)}. Ready for another try?`
}

interface LeaderboardResultProps {
  gameId: string
  token: string
  won: boolean
}

/** What a finished game means for today's leaderboard. Shows nothing when the leaderboard can't be reached. */
export default function LeaderboardResult({ gameId, token, won }: LeaderboardResultProps) {
  const [result, setResult] = useState<GameResult | null>(null)

  useEffect(() => {
    let stopped = false
    getGameResult(gameId, token).then((r) => { if (!stopped) setResult(r) }, () => {})
    return () => { stopped = true }
  }, [gameId, token])

  const message = result && (won ? winnerMessage(result) : loserMessage(result))
  return (
    <p aria-live="polite" className="min-h-12 max-w-sm text-base leading-relaxed text-secondary-100 empty:hidden">
      {message && (
        <>
          {message}{' '}
          {/* A new tab, so that the others can still ask for a rematch here */}
          <a href="/leaderboard" target="_blank" className="whitespace-nowrap text-board-400 underline underline-offset-4">See the leaderboard</a>
        </>
      )}
    </p>
  )
}
