import React from 'react'
import type { BoardPrediction } from '@/app/_components/board/Board'

/** Which rolls would land the player on a snake or ladder. */
export default function PredictionPanel({ predictions, big }: { predictions: BoardPrediction[]; big?: boolean }) {
  if (predictions.length === 0) {
    return <p className={`leading-relaxed text-secondary-400 ${big ? 'text-lg lg:text-2xl' : 'text-sm'}`}>No snakes or ladders within reach.</p>
  }
  return (
    <ul className={`list-none space-y-2 p-0 leading-snug ${big ? 'text-lg lg:text-2xl' : 'text-sm'}`}>
      {predictions.map((p) => (
        <li key={p.diceValue} className="text-secondary-300">
          Roll {p.diceValue}:{' '}
          <span className={`font-bold ${p.type === 'ladder' ? 'text-accent-400' : 'text-primary-400'}`}>
            {p.type === 'ladder' ? 'climb' : 'slide'} to {p.resolvedCell}
          </span>
        </li>
      ))}
    </ul>
  )
}
