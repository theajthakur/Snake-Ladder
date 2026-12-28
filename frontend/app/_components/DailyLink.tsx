'use client'

import React, { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { savedStreak } from '@/lib/challenge'

const noUpdates = () => () => {}

function message(): string {
  const { streak, playedToday } = savedStreak()
  if (playedToday) return `Done for today. ${streak === 1 ? 'Come back tomorrow to start a streak.' : `${streak} days in a row!`}`
  if (streak > 0) return `Play today to make it ${streak + 1} days in a row.`
  return 'One game a day, the same dice for everyone.'
}

/** The daily challenge on the home page, with the visitor's streak. */
export default function DailyLink() {
  const text = useSyncExternalStore(noUpdates, message, () => 'One game a day, the same dice for everyone.')
  return (
    <p className="mt-6 text-base text-secondary-400">
      <Link href="/play/daily" className="font-bold text-board-400 underline underline-offset-4">Daily challenge</Link>
      <span className="ml-2">{text}</span>
    </p>
  )
}
