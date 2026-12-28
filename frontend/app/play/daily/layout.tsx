import React from 'react'
import JsonLd from '@/app/_components/JsonLd'
import PlayGuide from '@/app/_components/PlayGuide'
import { breadcrumbSchema, pageMetadata } from '@/lib/site'

const PATH = '/play/daily'

export const metadata = pageMetadata({
  path: PATH,
  title: 'Daily Snake and Ladder Challenge: Guess the Turns',
  description:
    'One Snake and Ladder game a day, with the same dice for everyone. Guess how many turns it takes to reach 100, watch it play out and build your streak.',
})

const SECTIONS = [
  {
    heading: 'How the daily challenge works',
    paragraphs: [],
    listItems: [
      'Guess how many turns it takes to get from square 1 to square 100.',
      'Roll through the game. Everyone in the world gets the same dice that day.',
      'See how close you were, and send the challenge to a friend.',
      'Come back tomorrow. Every day you play adds one to your streak.',
    ],
    listType: 'ordered' as const,
    after: ['A 6 gives another roll in the same turn, just like in [the normal rules](/how-to-play).'],
  },
  {
    heading: 'How to make a good guess',
    paragraphs: [
      'The answer is always between 8 and 30 turns, and the average is about 21. A lucky ladder early on can make it much shorter, and the snake on 99 can make it much longer. The [odds for every snake and ladder](/blog/ultimate-strategy-guide) can help you decide.',
    ],
  },
]

const FAQS = [
  {
    question: 'When does a new challenge start?',
    answer: 'At midnight in India, which is 6:30 pm in London in winter and 1:30 pm in New York.',
  },
  {
    question: 'Can somebody cheat?',
    answer: 'Not by changing anything in their browser. The server picks the dice, sends them only after your guess is saved, and counts every streak itself. A friend could still tell you the answer, so don’t ask!',
  },
  {
    question: 'How is my streak saved without an account?',
    answer: 'Your browser keeps a secret key that belongs to your streak. If you clear your browser’s data or switch to another device, you start a new streak.',
  },
]

export default function DailyLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Daily challenge', path: PATH }])} />
      <PlayGuide sections={SECTIONS} faqs={FAQS}>{children}</PlayGuide>
    </>
  )
}
