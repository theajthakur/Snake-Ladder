'use client'

import React, { useEffect, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { getPlayersOnline, savedStreak } from '@/lib/challenge'
import { formatNumber } from '@/lib/formatNumber'

const noUpdates = () => () => {}

function message(): string {
  const { streak, playedToday } = savedStreak()
  if (playedToday) return `Done for today. ${streak === 1 ? 'Come back tomorrow to start a streak.' : `${streak} days in a row!`}`
  if (streak > 0) return `Play today to make it ${streak + 1} days in a row.`
  return 'One game a day, the same dice for everyone.'
}

/** How many people are playing. Disappears when the server doesn't know or can't be reached. */
function PlayersOnline() {
  // undefined while loading
  const [online, setOnline] = useState<number | null>()

  useEffect(() => {
    let stopped = false
    getPlayersOnline().then((n) => { if (!stopped) setOnline(n) }, () => { if (!stopped) setOnline(null) })
    return () => { stopped = true }
  }, [])

  if (online === undefined) {
    return <span aria-hidden="true" className="mt-2 block h-5 w-44 animate-pulse rounded bg-secondary-700 motion-reduce:animate-none" />
  }
  if (!online) return null
  return (
    <span className="mt-2 flex h-5 items-center gap-2 text-sm text-secondary-200">
      <span aria-hidden="true" className="size-2 rounded-full bg-accent-400" />
      <span><strong className="tabular-nums text-white">{formatNumber(online)}</strong> {online === 1 ? 'player is' : 'players are'} playing</span>
    </span>
  )
}

/** The daily challenge on the home page, with the visitor's streak. */
export default function DailyLink() {
  const text = useSyncExternalStore(noUpdates, message, () => 'One game a day, the same dice for everyone.')
  return (
    <Link
      href="/play/daily"
      className="group mt-6 flex items-center gap-3 rounded-xl border border-board-500/40 bg-secondary-800 p-4 text-secondary-100 no-underline transition-colors hover:border-board-500"
    >
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-lg font-bold">Daily challenge</span>
          <span className="rounded-full bg-primary-500 px-2.5 py-0.5 text-sm font-bold text-secondary-950"><span aria-hidden="true">🔥 </span>Hot</span>
        </span>
        <span className="mt-1 block text-base text-secondary-300">{text}</span>
        <PlayersOnline />
      </span>
      <ChevronRight size={24} aria-hidden="true" className="shrink-0 text-board-400" />
    </Link>
  )
}
