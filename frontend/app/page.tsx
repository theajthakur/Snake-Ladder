import React from 'react'
import Link from 'next/link'
import AdSense from '@/app/_components/AdSense'
import HeroBoard from '@/app/_components/HeroBoard'
import FaqList from '@/app/_components/FaqList'
import JsonLd from '@/app/_components/JsonLd'
import PlayButtons from '@/app/_components/PlayButtons'
import PromoBanner from '@/app/_components/PromoBanner'
import RichText from '@/app/_components/RichText'
import SiteFooter from '@/app/_components/SiteFooter'
import SiteHeader from '@/app/_components/SiteHeader'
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
    title: 'With friends online',
    text: 'Create a private Snake and Ladder multiplayer room for 2, 3 or 4 players and send the link on WhatsApp. Your friends join from any phone or computer.',
    href: '/play/online',
    link: 'Play Snake and Ladder with friends',
  },
  {
    title: 'Against the computer',
    text: 'Tap **Play now**. You join a player who is waiting, or play a bot if nobody is. The bot rolls the same fair dice as you.',
    href: '/blog/how-dice-math-works',
    link: 'See how the dice work',
  },
  {
    title: 'Together on one phone',
    text: 'Pass the phone after each turn. Up to four people can share one screen, which is handy on a train or in a classroom.',
    href: '/play/offline',
    link: 'Play on one device',
  },
]

const MORE = [
  {
    title: 'Know your odds',
    text: 'On our board, one player needs 64 rolls on average to reach 100, and the snake on 99 catches more than half of all players.',
    href: '/blog/ultimate-strategy-guide',
    link: 'The odds for every snake and ladder',
  },
  {
    title: 'Print a board, or design your own',
    text: 'Going somewhere without a signal? Print a board with a paper dice and counters, or place your own snakes and ladders.',
    href: '/printable-snake-and-ladder-board',
    link: 'Print a Snake and Ladder board',
  },
  {
    title: 'For students and classrooms',
    text: 'A simple way to practise counting, adding and taking turns. It opens on an interactive whiteboard with no accounts.',
    href: '/classroom',
    link: 'Set up a class game',
  },
  {
    title: 'Older than it looks',
    text: 'Snakes and Ladders began in India as a lesson about good and bad choices, long before it reached Europe.',
    href: '/blog/history-of-snakes-and-ladders',
    link: 'The history of the game',
  },
]

const FAQS = [
  {
    question: 'Can I play Snakes and Ladders online for free?',
    answer: 'Yes. Every way to play is free, and you don’t need an account.',
  },
  {
    question: 'How do I play Snake and Ladder online with friends?',
    answer: 'Tap Play with friends and create a room. Send the link, and the game starts when everyone has joined. Here is [the full guide](/multiplayer-guide).',
  },
  {
    question: 'Can 2 or 3 players play?',
    answer: 'Yes. A game takes 2, 3 or 4 players, either in an [online room](/play/online) or [on one device](/play/offline). On your own, you can play against the computer.',
  },
  {
    question: 'Do I need a 6 to start?',
    answer: 'Not with Quick start, which is on by default. Turn it off when you set up a game to play the classic way.',
  },
  {
    question: 'Is there a leaderboard?',
    answer: 'Yes. Win an online game in as few turns as you can to reach [today’s top 20](/leaderboard).',
  },
  {
    question: 'Can I play on my phone?',
    answer: 'Yes. It works in the browser on Android phones, iPhones, tablets and computers, with nothing to download.',
  },
  {
    question: 'Is Snakes and Ladders the same game?',
    answer: 'Yes. Snake and Ladder, Snakes and Ladders and [Saanp Seedhi](/saanp-seedhi) are names for the same game. In Tamil it is known as Paramapadham. Chutes and Ladders is the American version.',
  },
  {
    question: 'Is Snake and Ladder the same as Ludo?',
    answer: 'No. Both use dice, but in Ludo you race four tokens around a cross-shaped track. Here you move one token up a board of 100 squares.',
  },
]

const SECTION = 'px-5 py-20 sm:px-10 sm:py-28 lg:px-16'
const H2 = 'mb-12 max-w-2xl text-3xl font-bold leading-tight sm:text-4xl'

function Topic({ title, text, href, link }: (typeof MORE)[number]) {
  return (
    <div className="max-w-md">
      <h3 className="mb-3 text-xl font-bold">{title}</h3>
      <p className="mb-4 text-lg leading-relaxed text-ink-muted"><RichText text={text} /></p>
      <Link href={href} className="text-lg text-link underline underline-offset-4">{link}</Link>
    </div>
  )
}

export default function HomePage() {
  return (
    <div className="w-full overflow-x-hidden">
      <AdSense />
      <JsonLd data={schema} />

      <div className="flex min-h-svh flex-col bg-secondary-900 text-secondary-100">
        <SiteHeader playLink={false} />
        <div className="grid flex-1 items-center gap-14 px-5 pb-16 pt-8 sm:px-10 lg:grid-cols-2 lg:gap-20 lg:px-16 lg:py-10">
          <div>
            <h1 className="mb-6 max-w-xl text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl xl:text-7xl">
              Play Snakes and Ladders online
            </h1>
            <p className="mb-10 max-w-md text-lg leading-relaxed text-secondary-300 sm:text-xl">
              The classic Snake and Ladder board game, ready in seconds. Play with friends, a bot or the person next to you. It’s free, with no download and no account.
            </p>
            <PlayButtons />
          </div>
          <div className="mx-auto w-full max-w-xl lg:max-w-[min(100%,calc(100svh-9rem))]">
            <HeroBoard />
          </div>
        </div>
      </div>

      <main className="bg-page text-ink">
        <section className={SECTION}>
          <h2 className={H2}>Three ways to play Snake and Ladder online</h2>
          <div className="grid gap-14 lg:grid-cols-3">
            {WAYS_TO_PLAY.map((way) => <Topic key={way.href} {...way} />)}
          </div>
        </section>

        <section className={`${SECTION} bg-panel`}>
          <div className="grid gap-x-20 lg:grid-cols-2">
            <div>
              <h2 className="mb-6 text-3xl font-bold leading-tight sm:text-4xl">The rules in four lines</h2>
              <p className="mb-10 max-w-md text-lg leading-relaxed text-ink-muted">
                Read <Link href="/how-to-play" className="text-link underline underline-offset-4">the full rules</Link> for the
                classic start with a 6 and popular house rules.
              </p>
            </div>
            <ol className="max-w-xl list-decimal space-y-5 pl-6 text-lg leading-relaxed">
              <li>Take turns to roll the dice and move that many squares. A 6 gives you another roll.</li>
              <li>Stop at the bottom of a ladder and you climb to the top.</li>
              <li>Stop on a snake’s head and you slide down to its tail.</li>
              <li>Land exactly on 100 to win. Roll too high and you stay where you are.</li>
            </ol>
          </div>
        </section>

        <section className={SECTION}>
          <h2 className={H2}>More about the game</h2>
          <div className="grid gap-x-20 gap-y-16 md:grid-cols-2">
            {MORE.map((topic) => <Topic key={topic.href} {...topic} />)}
          </div>
          <div className="mt-20 max-w-4xl">
            <PromoBanner />
          </div>
        </section>

        <section className={`${SECTION} grid gap-x-20 border-t border-line lg:grid-cols-2`}>
          <h2 className={H2}>Common questions</h2>
          <FaqList faqs={FAQS} />
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
