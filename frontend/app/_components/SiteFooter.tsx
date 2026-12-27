import React from 'react'
import Link from 'next/link'
import { CookieSettingsButton } from './ConsentDialog'

const COLUMNS = [
  {
    title: 'Play',
    links: [
      ['/', 'Play Snake & Ladder'],
      ['/play/online', 'Online Multiplayer'],
      ['/play/offline', 'Offline & vs Bot'],
      ['/printable-snake-and-ladder-board', 'Printable Board'],
    ],
  },
  {
    title: 'Learn',
    links: [
      ['/how-to-play', 'Snake & Ladder Rules'],
      ['/multiplayer-guide', 'Play with Friends Online'],
      ['/faq', 'Questions & Answers'],
    ],
  },
  {
    title: 'Read',
    links: [
      ['/blog/ultimate-strategy-guide', 'Odds & Strategy'],
      ['/blog/history-of-snakes-and-ladders', 'History of the Game'],
      ['/blog/teaching-kids-math-with-dice', 'Teaching Maths'],
      ['/blog', 'All Articles'],
    ],
  },
  {
    title: 'About',
    links: [
      ['/about', 'About Us'],
      ['/contact', 'Contact'],
      ['/compatibility', 'Supported Devices'],
      ['/changelog', "What's New"],
      ['/privacy', 'Privacy Policy'],
      ['/terms', 'Terms'],
    ],
  },
]

/** The footer of every page with written content. */
export default function SiteFooter() {
  return (
    <footer className="w-full border-t border-secondary-800 mt-auto px-4 print:hidden py-8 font-sans text-secondary-400">
      <div className="max-w-7xl mx-auto space-y-8">
        <nav aria-label="Site" className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="m-0 mb-3 text-sm font-bold text-secondary-100">{column.title}</p>
              <ul className="m-0 p-0 list-none space-y-2.5 text-sm">
                {column.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-secondary-400 no-underline hover:text-primary-500 transition-colors">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-secondary-500">
          <span>© {new Date().getFullYear()} Snake &amp; Ladder Online</span>
          <CookieSettingsButton className="cursor-pointer border-0 bg-transparent p-0 text-xs text-secondary-500 hover:text-secondary-300" />
          <a
            href="https://peerlist.io/theajthakur/project/snake--ladder--online-multiplayer-game"
            rel="noreferrer"
            className="text-secondary-500 no-underline hover:text-secondary-300"
          >
            Peerlist
          </a>
        </div>
      </div>
    </footer>
  )
}
