import React from 'react'
import Link from 'next/link'
import AdSense from '@/app/_components/AdSense'
import GameMenu from '@/app/_components/GameMenu'
import FaqList from '@/app/_components/FaqList'
import JsonLd from '@/app/_components/JsonLd'
import RichText from '@/app/_components/RichText'
import SiteFooter from '@/app/_components/SiteFooter'
import {
  HOME_DESCRIPTION, HOME_TITLE, OG_IMAGE, ORGANIZATION_ID, SITE_NAME, SITE_URL, WEBSITE_ID, pageMetadata,
} from '@/lib/site'

export const metadata = pageMetadata({ path: '/', title: HOME_TITLE, description: HOME_DESCRIPTION })

const schema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      name: SITE_NAME,
      // Other names people search for this site by
      alternateName: ['SnakeLadder', 'Snake Ladder', 'Snake and Ladder Online', 'snakeladder.me'],
      url: `${SITE_URL}/`,
      inLanguage: 'en',
      publisher: { '@id': ORGANIZATION_ID },
    },
    {
      '@type': 'Organization',
      '@id': ORGANIZATION_ID,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/icon-512.png`,
    },
    {
      // Google shows nothing for VideoGame alone, so it is paired with WebApplication
      '@type': ['VideoGame', 'WebApplication'],
      '@id': `${SITE_URL}/#game`,
      name: SITE_NAME,
      alternateName: ['Snake and Ladder', 'Snakes and Ladders'],
      description: HOME_DESCRIPTION,
      url: `${SITE_URL}/`,
      image: `${SITE_URL}${OG_IMAGE.url}`,
      genre: ['Board game', 'Dice game'],
      playMode: ['SinglePlayer', 'MultiPlayer'],
      numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 4 },
      applicationCategory: 'GameApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      gamePlatform: 'Web browser',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': ORGANIZATION_ID },
    },
  ],
}

const WAYS_TO_PLAY = [
  {
    title: 'Snake and Ladder multiplayer',
    text: 'Create a private room for 2, 3 or 4 players and send the link on WhatsApp. Your friends join from any phone or computer.',
    href: '/play/online',
    link: 'Open a multiplayer room',
  },
  {
    title: 'Against the computer',
    text: 'Tap **Play Now**. You join a player who is waiting, or play a bot if nobody is. The bot rolls the same fair dice as you.',
    href: '/blog/how-dice-math-works',
    link: 'See how the dice work',
  },
  {
    title: 'Two players, one phone',
    text: 'Pass the phone after each turn. Up to four people can share one screen, which is handy on a train or in a classroom.',
    href: '/play/offline',
    link: 'Play on one device',
  },
]

const FAQS = [
  {
    question: 'Is this Snake and Ladder game free?',
    answer: 'Yes. Every way to play is free, and you don’t need an account.',
  },
  {
    question: 'How do I play Snake and Ladder online with friends?',
    answer: 'Tap Play with Friends Online, then Create Room. Send the link to your friends, and the game starts when everyone has joined. Here is [the full guide](/multiplayer-guide).',
  },
  {
    question: 'Do I need a 6 to start?',
    answer: 'Not with Quick start, which is on by default. Turn it off when you set up a game to play the classic way.',
  },
  {
    question: 'Can I play on my phone?',
    answer: 'Yes. It works in the browser on Android phones, iPhones, tablets and computers, with nothing to download.',
  },
  {
    question: 'Is Snakes and Ladders the same game?',
    answer: 'Yes. Snake and Ladder, Snakes and Ladders and Saanp Seedhi are names for the same game. Chutes and Ladders is the American version.',
  },
]

const H2 = 'm-0 mb-4 text-xl sm:text-2xl font-bold font-sans text-secondary-100'
const TEXT = 'm-0 text-sm sm:text-base leading-relaxed text-secondary-400'

export default function HomePage() {
  return (
    <div className="flex flex-col items-center min-h-screen w-full bg-secondary-900 pt-8 font-sans text-secondary-100 overflow-x-hidden">
      <AdSense />
      <JsonLd data={schema} />
      <main className="flex w-full flex-col items-center px-4">
        <GameMenu />

        <div className="w-full max-w-4xl mt-16 mb-16 pt-12 border-t border-secondary-800 space-y-14">
          <section>
            <h2 className={H2}>Play Snake and Ladder online, no download</h2>
            <p className={TEXT}>
              This is the classic Snakes and Ladders board game in your browser. Tap Play Now and you are rolling
              in seconds. There is no app to install and no login, on a phone, tablet or computer.
            </p>
          </section>

          <section>
            <h2 className={H2}>Three ways to play</h2>
            <div className="grid gap-5 md:grid-cols-3">
              {WAYS_TO_PLAY.map((way) => (
                <div key={way.href} className="flex flex-col rounded-xl border border-secondary-800 p-5">
                  <h3 className="m-0 mb-2 text-base font-bold text-secondary-100">{way.title}</h3>
                  <p className="m-0 mb-4 text-sm leading-relaxed text-secondary-400"><RichText text={way.text} /></p>
                  <Link href={way.href} className="mt-auto text-sm font-bold text-primary-400 hover:text-primary-300">{way.link}</Link>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <h2 className={H2}>Snake and Ladder rules</h2>
              <ol className="m-0 pl-5 list-decimal space-y-2 text-sm sm:text-base leading-relaxed text-secondary-400">
                <li>Take turns to roll the dice and move that many squares.</li>
                <li>Stop at the bottom of a ladder and you climb to the top.</li>
                <li>Stop on a snake’s head and you slide down to its tail.</li>
                <li>Land exactly on 100 to win. Roll too high and you stay where you are.</li>
              </ol>
              <p className={`${TEXT} mt-4`}>
                Read <Link href="/how-to-play" className="text-primary-400">the full rules</Link>, including the classic
                start with a 6 and popular house rules.
              </p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element -- already a small AVIF, shared with the game */}
            <img
              src="/bg.avif"
              alt="Snake and Ladder board with 100 numbered squares, 8 snakes and 6 ladders"
              width={740}
              height={740}
              loading="lazy"
              decoding="async"
              className="mx-auto h-auto w-full max-w-sm rounded-xl"
            />
          </section>

          <section>
            <h2 className={H2}>Know your odds</h2>
            <p className={TEXT}>
              On our board, one player needs 64 rolls on average to reach 100, and the snake on 99 catches more than half
              of all players. See <Link href="/blog/ultimate-strategy-guide" className="text-primary-400">the odds for every snake and ladder</Link>.
              The game is also much older than it looks: read about{' '}
              <Link href="/blog/history-of-snakes-and-ladders" className="text-primary-400">its beginnings in India</Link>.
            </p>
          </section>

          <section>
            <h2 className={H2}>Print a board, or design your own</h2>
            <p className={TEXT}>
              Going somewhere without a signal? <Link href="/printable-snake-and-ladder-board" className="text-primary-400">Print a Snake and Ladder board</Link>{' '}
              with a paper dice and counters. You can also place your own snakes and ladders and see how long your board takes to win.
            </p>
          </section>

          <section>
            <h2 className={H2}>For students and classrooms</h2>
            <p className={TEXT}>
              A simple Snakes and Ladders game is a good way to practise counting, adding and taking turns. It opens on an
              interactive whiteboard with no accounts. Here are{' '}
              <Link href="/blog/teaching-kids-math-with-dice" className="text-primary-400">activities for each age</Link>.
            </p>
          </section>

          <section>
            <h2 className={H2}>Common questions</h2>
            <FaqList faqs={FAQS} />
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
