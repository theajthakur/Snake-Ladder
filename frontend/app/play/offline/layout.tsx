import React from 'react'
import JsonLd from '@/app/_components/JsonLd'
import PlayGuide from '@/app/_components/PlayGuide'
import { breadcrumbSchema, pageMetadata } from '@/lib/site'

export const metadata = pageMetadata({
  path: '/play/offline',
  title: 'Snake and Ladder Offline: 2 to 4 Players or vs Computer',
  description:
    'Play Snake and Ladder on one device. Pass the phone between 2, 3 or 4 players, or take on the computer. Free in your browser, with nothing to install.',
})

const SECTIONS = [
  {
    heading: 'Snake and Ladder for 2, 3 or 4 players on one device',
    paragraphs: [
      'Choose how many people are playing, add names if you like, and start. After each turn, pass the phone or tablet to the next player. On a laptop or a classroom screen, everyone can gather round.',
      'New to the game? The [rules of Snake and Ladder](/how-to-play) take two minutes to read.',
    ],
  },
  {
    heading: 'Play against the computer',
    paragraphs: [
      'No one to play with? Tap **Play a Bot Instead**. The bot rolls the same dice as you, so you have an equal chance. The game counts your wins and your best streak on this device.',
    ],
  },
]

const FAQS = [
  {
    question: 'Does it work without the internet?',
    answer: 'You need a connection to open the game. After the board has loaded, the game runs on your device.',
  },
  {
    question: 'Will I lose my game if I close the page?',
    answer: 'No. Your browser saves it after every turn. Open this page again on the same device to continue.',
  },
  {
    question: 'What does Quick start do?',
    answer: 'Everyone begins on square 1 and moves from the first roll. Turn it off to play the classic way, where you need a 6 to enter the board.',
  },
]

export default function OfflineLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Offline', path: '/play/offline' }])} />
      <PlayGuide sections={SECTIONS} faqs={FAQS}>{children}</PlayGuide>
    </>
  )
}
