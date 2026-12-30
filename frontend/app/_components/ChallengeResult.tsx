import React from 'react'
import type { Challenge } from '@/lib/challenge'
import GamingButton from './GamingButton'
import LobbyShell from './LobbyShell'
import ShareResult from './ShareResult'

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function StreakText({ challenge }: { challenge: Challenge }) {
  if (challenge.streak === 0) return null
  if (challenge.streak === 1 && challenge.guess !== null) {
    return <p className="text-lg"><strong className="text-board-400">Day 1 of your streak.</strong> Play tomorrow to keep it going.</p>
  }
  return (
    <p className="text-lg">
      <strong className="text-board-400">{challenge.streak === 1 ? 'You played yesterday.' : `${challenge.streak} days in a row.`}</strong>{' '}
      {challenge.guess === null ? 'Play today to keep your streak going.'
        : challenge.best_streak > challenge.streak ? `Your best is ${challenge.best_streak}.` : 'That’s your best streak yet.'}
    </p>
  )
}

/** The end of the daily challenge. */
export default function ChallengeResult({ challenge, guess, turns, onReplay }: { challenge: Challenge; guess: number; turns: number; onReplay: () => void }) {
  const off = Math.abs(guess - turns)
  const headline = off === 0 ? 'Exactly right!' : off <= 3 ? 'So close!' : `${count(off, 'turn')} off`
  return (
    <LobbyShell withGuide back title={headline} intro={`Today’s game took ${turns} turns, and you guessed ${guess}.`}>
      <div className="space-y-8">
        {challenge.closer_than !== null && <p className="text-lg">You were closer than {challenge.closer_than}% of today’s players.</p>}
        <StreakText challenge={challenge} />
        <div className="space-y-4">
          <ShareResult
            mode="daily"
            path="/play/daily?shared=1"
            // Never give the answer away
            text={off === 0
              ? 'I guessed today’s Snake & Ladder challenge exactly right! Can you?'
              : `I was ${count(off, 'turn')} off in today’s Snake & Ladder challenge. Can you guess closer?`}
          />
          <GamingButton onClick={onReplay} theme="secondary" className="w-full">Watch the game again</GamingButton>
        </div>
        <p className="text-base text-secondary-400">The next challenge starts at midnight in India.</p>
      </div>
    </LobbyShell>
  )
}
