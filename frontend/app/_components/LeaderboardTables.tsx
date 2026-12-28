'use client'

import React, { useEffect, useState } from 'react'
import { getLeaderboard, type Leaderboard } from '@/lib/leaderboard'

// The server sends plain dates, already in Indian time
const formatDate = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' })

const TH = 'pb-3 text-left text-base font-normal text-ink-muted'
const TD = 'border-t border-line py-3'

interface Row {
  rank: number
  name: string | null
  turns: number
  is_you: boolean
  day?: string
}

function ScoreTable({ caption, rows }: { caption: string; rows: Row[] }) {
  const withDay = rows.some((r) => r.day)
  return (
    <table className="w-full border-collapse text-lg">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col" className={`${TH} w-14`}>Place</th>
          <th scope="col" className={TH}>Player</th>
          {withDay && <th scope="col" className={TH}>Day</th>}
          <th scope="col" className={`${TH} text-right`}>Turns</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.rank} className={row.is_you ? 'font-bold text-link' : undefined}>
            <td className={`${TD} tabular-nums`}>{row.rank}</td>
            <td className={`${TD} break-words pr-3`}>
              {row.name ?? <span className="text-ink-muted">Score to beat</span>}
              {row.is_you && ' (you)'}
            </td>
            {withDay && <td className={`${TD} whitespace-nowrap pr-3 text-ink-muted`}>{row.day && formatDate(row.day, { day: 'numeric', month: 'short' })}</td>}
            <td className={`${TD} text-right tabular-nums`}>{row.turns}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Both boards. Starts with the server's copy, then loads the latest one with the visitor's own place marked. */
export default function LeaderboardTables({ initial }: { initial: Leaderboard | null }) {
  const [board, setBoard] = useState(initial)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let stopped = false
    getLeaderboard()
      .then((latest) => { if (!stopped) setBoard(latest) }, () => {})
      .finally(() => { if (!stopped) setLoading(false) })
    return () => { stopped = true }
  }, [])

  if (!board) {
    return (
      <p className="min-h-40 text-lg text-ink-muted" aria-live="polite">
        {loading ? 'Loading the scores...' : 'The scores can’t be loaded right now. Please try again in a few minutes.'}
      </p>
    )
  }

  const day = formatDate(board.day, { weekday: 'long', day: 'numeric', month: 'long' })
  const month = formatDate(board.month, { month: 'long', year: 'numeric' })
  return (
    <div className="grid gap-x-20 gap-y-16 lg:grid-cols-2">
      <section>
        <h2 className="mb-2 text-2xl font-bold">{board.locked ? 'Final scores' : 'Fastest wins'}, {day}</h2>
        <p className="mb-8 text-lg text-ink-muted">
          {board.locked ? 'Today’s leaderboard opens at 5 am India time. Games played before then count too.' : 'A new day starts at midnight in India.'}
        </p>
        <ScoreTable caption={`Fastest wins on ${day}`} rows={board.entries} />
      </section>
      <section>
        <h2 className="mb-2 text-2xl font-bold">Best of {month}</h2>
        <p className="mb-8 text-lg text-ink-muted">The top 3 players of each finished day compete here.</p>
        {board.monthly.length > 0
          ? <ScoreTable caption={`Best daily winners of ${month}`} rows={board.monthly} />
          : <p className="border-t border-line pt-4 text-lg">Nobody has qualified yet. Win an online game today and be the first.</p>}
        {/* Missing while an older server is still running */}
        {board.champions?.length > 0 && (
          <>
            <h3 className="mb-6 mt-14 text-xl font-bold">Winners of {formatDate(board.last_month, { month: 'long', year: 'numeric' })}</h3>
            <ScoreTable caption="Winners of the month before" rows={board.champions} />
          </>
        )}
      </section>
    </div>
  )
}
