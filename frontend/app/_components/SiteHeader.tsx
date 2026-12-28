import React from 'react'
import Link from 'next/link'

const LINKS = [
  ['/how-to-play', 'Rules'],
  ['/leaderboard', 'Leaderboard'],
  ['/blog', 'Articles'],
  ['/printable-snake-and-ladder-board', 'Print a board'],
]

/** The top bar of every page except a running game. */
export default function SiteHeader({ playLink = true }: { playLink?: boolean }) {
  return (
    <header className="flex w-full items-center justify-between gap-6 bg-secondary-900 px-5 py-4 text-secondary-100 print:hidden sm:px-10 lg:px-16">
      <Link href="/" className="flex items-center gap-3 whitespace-nowrap text-lg font-bold text-secondary-100 no-underline">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny fixed-size logo */}
        <img src="/icon-48.png" alt="" width={36} height={36} />
        Snake &amp; Ladder
      </Link>
      <nav aria-label="Main" className="flex items-center gap-8 text-base">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className="hidden text-secondary-200 no-underline hover:text-board-400 md:block">{label}</Link>
        ))}
        {playLink ? (
          <Link href="/" className="rounded-lg bg-board-500 px-5 py-2.5 font-bold text-secondary-900 no-underline hover:bg-board-400">Play</Link>
        ) : (
          <Link href="/how-to-play" className="text-secondary-200 no-underline hover:text-board-400 md:hidden">Rules</Link>
        )}
      </nav>
    </header>
  )
}
