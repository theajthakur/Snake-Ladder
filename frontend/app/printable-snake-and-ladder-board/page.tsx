import React from 'react'
import AdSense from '@/app/_components/AdSense'
import BoardMaker from '@/app/_components/BoardMaker'
import ContentSections, { type ContentSection } from '@/app/_components/ContentSections'
import FaqList, { type Faq } from '@/app/_components/FaqList'
import JsonLd from '@/app/_components/JsonLd'
import ReadingPage from '@/app/_components/ReadingPage'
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
    <ReadingPage>
      <AdSense />
      <JsonLd data={breadcrumbSchema([{ name: 'Printable Board', path: PATH }])} />
      <div className="mx-auto max-w-6xl print:max-w-none">
        <div className="mb-14 max-w-2xl print:hidden">
          <h1 className="mb-5 text-4xl font-bold leading-tight sm:text-5xl">Printable Snake and Ladder Board</h1>
          <p className="text-xl leading-relaxed text-ink-muted">
            Print our board with a paper dice and counters, or make your own. It’s free, and there’s nothing to download first.
          </p>
        </div>
        <BoardMaker />
        <div className="mx-auto mt-24 max-w-2xl space-y-14 print:hidden">
          <ContentSections sections={SECTIONS} />
          <section>
            <h2 className="mb-6 text-2xl font-bold">Common questions</h2>
            <FaqList faqs={FAQS} />
          </section>
        </div>
      </div>
    </ReadingPage>
  )
}
