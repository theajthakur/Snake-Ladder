import React from 'react'
import JsonLd from '@/app/_components/JsonLd'
import PlayGuide from '@/app/_components/PlayGuide'
import { breadcrumbSchema, pageMetadata } from '@/lib/site'

export const metadata = pageMetadata({
  path: '/play/online',
  title: 'Snake and Ladder Multiplayer: Create or Join an Online Room',
  description:
    'Play Snake and Ladder multiplayer in your browser. Create a private room for 2, 3 or 4 players, share the link, and roll. Free, with no account or download.',
})

const SECTIONS = [
  {
    heading: 'Play Snake and Ladder with friends online',
    paragraphs: [
      'Create a room above, then send the link to your friends. They open it on any phone or computer, type a nickname, and join. The game starts when the room is full.',
      'Choose **Friends only** to keep the room private, or **Anyone** to meet other players. For each step in detail, see [how to play online with friends](/multiplayer-guide).',
    ],
  },
  {
    heading: 'What happens in a room',
    paragraphs: [],
    listItems: [
      'Two, three or four players take turns on the same board.',
      'Our server rolls the dice for everyone, so [nobody can cheat](/blog/how-dice-math-works).',
      'Send emoji reactions while you wait for your turn.',
      'Ask for a rematch at the end. The room keeps score.',
    ],
    listType: 'unordered' as const,
  },
]

const FAQS = [
  {
    question: 'Where is my invite code?',
    answer: 'You see it in the waiting room after you create a room. You can copy the full link there too, which is easier for your friends.',
  },
  {
    question: 'Can I play if nobody I know is online?',
    answer: 'Yes. Tap **vs Computer** at the top to play right away. Or choose **Join a room** to see open rooms with a free seat.',
  },
  {
    question: 'Can we play on one phone instead?',
    answer: 'Yes. Use [the offline game](/play/offline) and pass the phone after each turn.',
  },
]

export default function OnlineLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Online Multiplayer', path: '/play/online' }])} />
      <PlayGuide sections={SECTIONS} faqs={FAQS}>{children}</PlayGuide>
    </>
  )
}
