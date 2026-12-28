import React from 'react'
import Link from 'next/link'
import FaqList, { type Faq } from '@/app/_components/FaqList'
import JsonLd from '@/app/_components/JsonLd'
import LeaderboardTables from '@/app/_components/LeaderboardTables'
import ReadingPage from '@/app/_components/ReadingPage'
import type { Leaderboard } from '@/lib/leaderboard'
import { breadcrumbSchema, pageMetadata } from '@/lib/site'

const PATH = '/leaderboard'

// Search engines get a copy at most five minutes old. Visitors then load the latest scores.
export const revalidate = 300

export const metadata = pageMetadata({
  path: PATH,
  title: 'Snake and Ladder Leaderboard: Today’s Fastest Wins',
  description:
    'See who won Snake and Ladder in the fewest turns today, and the best players of the month. Play an online room to join the leaderboard. No account needed.',
})

const FAQS: Faq[] = [
  {
    question: 'How do I get on the leaderboard?',
    answer: 'Win a game in an [online room](/play/online) in as few turns as you can. Your best win of the day counts. Games against a bot or on one device don’t count, because your own browser rolls the dice there.',
  },
  {
    question: 'How are turns counted?',
    answer: 'Counting starts when you enter the board. If you roll a 6 and go again, all those rolls are one turn. Quick start and classic games share one leaderboard, so waiting for your first 6 doesn’t cost you anything.',
  },
  {
    question: 'When does the leaderboard open and close?',
    answer: 'A day runs from midnight to midnight in India. Today’s scores are hidden until 5 am, but games played before then count.',
  },
  {
    question: 'How does the monthly leaderboard work?',
    answer: 'The top 3 real players of each day qualify. The 20 with the fewest turns make the monthly list, with one place per player.',
  },
  {
    question: 'Why are there bots on the list?',
    answer: 'They give you a score to beat when few people have played. They are always marked as bots, and they can’t qualify for the monthly leaderboard.',
  },
  {
    question: 'Can I remove my name?',
    answer: 'Yes. [Contact me](/contact) with the nickname and the day.',
  },
]

async function loadBoard(): Promise<Leaderboard | null> {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'}/leaderboard`, {
      signal: AbortSignal.timeout(9000),
    })
    if (!response.ok) throw new Error(`The leaderboard answered ${response.status}`)
    return await response.json()
  } catch (error) {
    // While the site is being built there is no earlier copy. Later, failing here keeps the last good one.
    if (process.env.NEXT_PHASE === 'phase-production-build') return null
    throw error
  }
}

export default async function LeaderboardPage() {
  const board = await loadBoard()
  return (
    <ReadingPage>
      <JsonLd data={breadcrumbSchema([{ name: 'Leaderboard', path: PATH }])} />
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 max-w-2xl">
          <h1 className="mb-5 text-4xl font-bold leading-tight sm:text-5xl">Snake and Ladder Leaderboard</h1>
          <p className="mb-8 text-xl leading-relaxed text-ink-muted">
            The players who reached 100 in the fewest turns. Win an online game to join them.
          </p>
          <Link href="/play/online" className="inline-block rounded-lg bg-board-500 px-6 py-3 text-lg font-bold text-secondary-900 no-underline hover:bg-board-400">Play online</Link>
        </div>
        <LeaderboardTables initial={board} />
        <section className="mt-24 max-w-2xl">
          <h2 className="mb-6 text-2xl font-bold">How it works</h2>
          <FaqList faqs={FAQS} />
        </section>
      </div>
    </ReadingPage>
  )
}
