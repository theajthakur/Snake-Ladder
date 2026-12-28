import React from 'react'
import Link from 'next/link'
import { CookieSettingsButton } from './ConsentDialog'
import FooterVideo from './FooterVideo'

const LINK_GROUPS = [
  {
    title: 'Play',
    links: [
      ['/', 'Home'],
      ['/play/online', 'With friends online'],
      ['/play/offline', 'On one device'],
      ['/play/daily', 'Daily challenge'],
      ['/leaderboard', 'Leaderboard'],
      ['/classroom', 'In the classroom'],
      ['/printable-snake-and-ladder-board', 'Print a board'],
    ],
  },
  {
    title: 'Learn',
    links: [
      ['/how-to-play', 'Rules'],
      ['/multiplayer-guide', 'Online game guide'],
      ['/faq', 'Questions and answers'],
      ['/saanp-seedhi', 'सांप सीढ़ी (हिंदी)'],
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
      ['/about', 'About'],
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
    <footer className="w-full bg-secondary-950 px-5 py-14 text-secondary-300 print:hidden sm:px-10 lg:px-16 lg:py-12">
      {/* On a large screen the video stands beside the links and the bottom line */}
      <div className="mx-auto grid max-w-7xl gap-x-8 gap-y-12 md:grid-cols-3 lg:grid-cols-[1fr_auto] lg:gap-x-8 lg:gap-y-8 xl:gap-x-16">
        <nav aria-label="Site" className="grid grid-cols-2 gap-x-8 md:col-span-2 lg:col-span-1 lg:gap-x-4 xl:gap-x-8">
          {[LINK_GROUPS.slice(0, 2), LINK_GROUPS.slice(2)].map((groups) => (
            <div key={groups[0].title} className="space-y-12 lg:grid lg:grid-cols-2 lg:gap-x-4 lg:space-y-0 xl:gap-x-8">
              {groups.map((group) => (
                <div key={group.title}>
                  <p className="mb-4 text-base font-bold text-secondary-100">{group.title}</p>
                  <ul className="list-none space-y-3 p-0 text-base">
                    {group.links.map(([href, label]) => (
                      <li key={href}>
                        <Link href={href} className="text-secondary-300 no-underline hover:text-board-400">{label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ))}
        </nav>
        <FooterVideo className="md:flex md:justify-end lg:row-span-2" />
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t border-secondary-800 pt-8 text-sm text-secondary-400 md:col-span-3 lg:col-span-1 lg:self-end lg:pt-6">
          <span>© {new Date().getFullYear()} Snake &amp; Ladder Online</span>
          <span className="flex gap-8">
            <CookieSettingsButton className={`cursor-pointer border-0 bg-transparent p-0 text-sm ${SMALL_LINK}`} />
            <a href="https://peerlist.io/theajthakur/project/snake--ladder--online-multiplayer-game" rel="noreferrer" className={SMALL_LINK}>
              Peerlist
            </a>
          </span>
        </div>
      </div>
    </footer>
  )
}
