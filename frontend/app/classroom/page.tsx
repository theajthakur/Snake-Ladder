import React from 'react'
import ClassroomSetup from '@/app/_components/ClassroomSetup'
import ContentSections, { type ContentSection } from '@/app/_components/ContentSections'
import FaqList, { type Faq } from '@/app/_components/FaqList'
import JsonLd from '@/app/_components/JsonLd'
import ReadingPage from '@/app/_components/ReadingPage'
import { breadcrumbSchema, pageMetadata } from '@/lib/site'

const PATH = '/classroom'

export const metadata = pageMetadata({
  path: PATH,
  title: 'Snakes and Ladders for the Classroom: Big Screen, Team Names',
  description:
    'Play Snakes and Ladders with the whole class on a projector or interactive whiteboard. Name 2 to 4 teams, show the board full screen and roll. Free, no accounts.',
})

const SECTIONS: ContentSection[] = [
  {
    heading: 'How to run a class game',
    paragraphs: [],
    listItems: [
      'Open this page on the computer that is connected to your projector or whiteboard.',
      'Split the class into 2, 3 or 4 teams and type their names.',
      'Start the game, then tap the full screen button next to the board.',
      'Each team sends someone to tap the dice. Pressing Space on the keyboard rolls it too.',
    ],
    listType: 'ordered',
    after: ['A 6 gives a team another roll. The other rules are in [how to play](/how-to-play).'],
  },
  {
    heading: 'Turn it into a lesson',
    paragraphs: ['The game is pure luck, so every team has a chance, whatever its level.'],
    listItems: [
      '**Answer first.** Ask a question before each roll. A right answer earns the roll, and a wrong one passes it on.',
      '**Say the sum.** Before the token moves, the team works out where it will land.',
      '**Predict the danger.** The panel shows which rolls reach a snake or a ladder. Ask how likely the next one is.',
      '**Keep score.** Tap Rematch after each game. The wins of every team add up across the lesson.',
    ],
    listType: 'unordered',
    after: ['There are more ideas for each age in [teaching maths with Snakes and Ladders](/blog/teaching-kids-math-with-dice). For group work at the tables, [print a blank board](/printable-snake-and-ladder-board).'],
  },
]

const FAQS: Faq[] = [
  {
    question: 'Do pupils need an account or a device?',
    answer: 'No. The class shares one screen, and nobody signs up. Team names stay in the browser of that computer.',
  },
  {
    question: 'How long does a game take?',
    answer: 'With two teams, a game lasts about 34 rounds on average. With four teams it is about 23 rounds, because the game ends when the first team reaches 100. You can stop at any time and let the team in front win.',
  },
  {
    question: 'Can we continue in the next lesson?',
    answer: 'Yes. The browser saves the game after every roll. Open the [one device game](/play/offline) on the same computer to go on.',
  },
]

export default function ClassroomPage() {
  return (
    <ReadingPage>
      <JsonLd data={breadcrumbSchema([{ name: 'Classroom', path: PATH }])} />
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-x-20 gap-y-12 lg:grid-cols-2">
          <div>
            <h1 className="mb-5 text-4xl font-bold leading-tight sm:text-5xl">Snakes and Ladders for the classroom</h1>
            <p className="max-w-md text-xl leading-relaxed text-ink-muted">
              Put the board on your projector or whiteboard and let teams play against each other. Names and dice are large enough for the back row.
            </p>
          </div>
          <ClassroomSetup />
        </div>
        <div className="mt-24 max-w-2xl space-y-14">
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
