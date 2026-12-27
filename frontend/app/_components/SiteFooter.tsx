import React from 'react'
import Link from 'next/link'
import { CookieSettingsButton } from './ConsentDialog'

const COLUMNS = [
  {
    title: 'Play',
    links: [
      ['/', 'Home'],
      ['/play/online', 'With friends online'],
      ['/play/offline', 'On one device'],
      ['/printable-snake-and-ladder-board', 'Print a board'],
    ],
  },
  {
    title: 'Learn',
    links: [
      ['/how-to-play', 'Rules'],
      ['/multiplayer-guide', 'Online game guide'],
      ['/faq', 'Questions and answers'],
    ],
  },
  {
    title: 'Read',
    links: [
      ['/blog/ultimate-strategy-guide', 'Odds and strategy'],
      ['/blog/history-of-snakes-and-ladders', 'History of the game'],
      ['/blog/teaching-kids-math-with-dice', 'Teaching maths'],
      ['/blog', 'All articles'],
    ],
  },
  {
    title: 'About',
    links: [
      ['/about', 'About us'],
      ['/contact', 'Contact'],
      ['/compatibility', 'Supported devices'],
      ['/changelog', 'What’s new'],
      ['/privacy', 'Privacy policy'],
      ['/terms', 'Terms'],
    ],
  },
]

const SMALL_LINK = 'text-secondary-400 no-underline hover:text-board-400'

/** The footer of every page except a running game. */
export default function SiteFooter() {
  return (
    <footer className="w-full bg-secondary-950 px-5 py-14 text-secondary-300 print:hidden sm:px-10 lg:px-16">
      <nav aria-label="Site" className="grid grid-cols-2 gap-x-8 gap-y-12 md:grid-cols-4">
        {COLUMNS.map((column) => (
          <div key={column.title}>
            <p className="mb-4 text-base font-bold text-secondary-100">{column.title}</p>
            <ul className="list-none space-y-3 p-0 text-base">
              {column.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-secondary-300 no-underline hover:text-board-400">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-14 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t border-secondary-800 pt-8 text-sm text-secondary-400">
        <span>© {new Date().getFullYear()} Snake &amp; Ladder Online</span>
        <span className="flex gap-8">
          <CookieSettingsButton className={`cursor-pointer border-0 bg-transparent p-0 text-sm ${SMALL_LINK}`} />
          <a href="https://peerlist.io/theajthakur/project/snake--ladder--online-multiplayer-game" rel="noreferrer" className={SMALL_LINK}>
            Peerlist
          </a>
        </span>
      </div>
    </footer>
  )
}
