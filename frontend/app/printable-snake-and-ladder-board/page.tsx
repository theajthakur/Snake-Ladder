import React from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import AdSense from '@/app/_components/AdSense'
import BoardMaker from '@/app/_components/BoardMaker'
import ContentSections, { type ContentSection } from '@/app/_components/ContentSections'
import FaqList, { type Faq } from '@/app/_components/FaqList'
import JsonLd from '@/app/_components/JsonLd'
import SiteFooter from '@/app/_components/SiteFooter'
import { breadcrumbSchema, pageMetadata } from '@/lib/site'

const PATH = '/printable-snake-and-ladder-board'

export const metadata = pageMetadata({
  path: PATH,
  title: 'Printable Snake and Ladder Board: Free, Blank or Custom',
  description:
    'Print a free Snake and Ladder board with a paper dice and counters. Use ours, start from a blank template, or design your own and see how long it takes to win.',
})

const SECTIONS: ContentSection[] = [
  {
    heading: 'How to print and set up',
    paragraphs: [],
    listItems: [
      'Choose our board, a random one or a blank one, then tap **Print this board**.',
      'In the print window, choose A4 or Letter in portrait. To keep the board as a file, choose **Save as PDF**.',
      'Cut out the counters and the dice. Fold the dice along the lines and glue the tabs. Card or thick paper works best.',
      'No dice? Write 1 to 6 on slips of paper and draw one each turn. Put it back every time.',
    ],
    listType: 'ordered',
    after: ['Need the rules? Here is [how to play](/how-to-play).'],
  },
  {
    heading: 'Design a board that is fun to play',
    paragraphs: [
      'The number under the controls shows how long your board takes to finish. It is an exact calculation, not a guess, and it changes as you edit.',
    ],
    listItems: [
      '**For young children, aim for 25 to 35 rolls.** Use long ladders and short snakes. An empty board takes about 33.',
      '**For a longer game, add snakes in the 80s and 90s.** On an empty board, one snake from 97 to 30 adds about 9 rolls.',
      '**Leave gaps.** Six snakes in a row can’t be passed, and the maker warns you if a board can’t be won.',
      '**Mix the lengths.** One huge ladder and one terrible snake give everyone a story to tell.',
    ],
    listType: 'unordered',
  },
  {
    heading: 'Ideas for the classroom',
    paragraphs: ['Print the blank board and let the class fill it in.'],
    listItems: [
      '**Good choices, bad choices.** Children write a kind act at the foot of each ladder and an unkind one at each snake’s head. It is close to [how the game began in India](/blog/history-of-snakes-and-ladders).',
      '**Question squares.** Mark ten squares. Players answer a question to stay there.',
      '**Test a prediction.** Groups design a board, guess how many rolls it takes, play it, and compare the result with the calculated number.',
    ],
    listType: 'unordered',
    after: ['There are more activities in [teaching maths with Snakes and Ladders](/blog/teaching-kids-math-with-dice).'],
  },
]

const FAQS: Faq[] = [
  {
    question: 'Is the board free to print?',
    answer: 'Yes. Print as many as you like for home, school or a club.',
  },
  {
    question: 'How do I save the board as a PDF?',
    answer: 'Tap Print this board, then choose “Save as PDF” as the printer. On an iPhone, open the print preview and use the share button.',
  },
  {
    question: 'Can I play my own board online?',
    answer: 'Not yet. Online games use our standard board. Your own design is for printing.',
  },
]

export default function PrintableBoardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-secondary-900 font-sans text-secondary-100 print:block print:min-h-0 print:bg-white">
      <AdSense />
      <JsonLd data={breadcrumbSchema([{ name: 'Printable Board', path: PATH }])} />

      <header className="flex items-center justify-between gap-3 border-b border-secondary-800 px-4 py-4 sm:px-6 print:hidden">
        <Link href="/" className="flex items-center gap-2 whitespace-nowrap font-orbitron text-lg font-black tracking-tight text-secondary-200 no-underline hover:text-primary-500">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny fixed-size logo */}
          <img src="/icon-48.png" alt="" width={28} height={28} />
          <span>Snake &amp; Ladder</span>
        </Link>
        <Link href="/" className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-primary-600 px-3 py-2 text-sm font-bold text-white no-underline hover:bg-primary-500">
          <ArrowLeft size={14} />
          <span>Play Game</span>
        </Link>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 md:px-8 print:max-w-none print:p-0">
        <div className="print:hidden">
          <h1 className="m-0 mb-3 text-3xl font-black tracking-tight">Printable Snake and Ladder Board</h1>
          <p className="m-0 mb-8 max-w-2xl text-base leading-relaxed text-secondary-400">
            Print our board with a paper dice and counters, or make your own. It’s free, and there’s nothing to download first.
          </p>
        </div>

        <BoardMaker />

        <div className="mt-14 max-w-3xl space-y-10 print:hidden">
          <ContentSections sections={SECTIONS} />
          <section>
            <h2 className="mb-4 text-lg font-bold text-secondary-100 sm:text-xl">Common questions</h2>
            <FaqList faqs={FAQS} />
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
