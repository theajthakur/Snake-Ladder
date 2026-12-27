import React from 'react'
import { Trophy } from 'lucide-react'
import PlayerToken from '@/app/_components/PlayerToken'
import { LADDERS, SNAKES, type Ladder as LadderData, type Snake as SnakeData } from '@/app/data/boardData'
import { SQUARES_FROM_TOP, squareCentre, squarePlace } from '@/lib/boardLayout'
import { DEFAULT_THEME, type BoardTheme } from '@/lib/boardThemes'
import Ladder from './Ladder'
import Snake from './Snake'

export interface BoardPrediction {
  diceValue: number
  targetCell: number
  resolvedCell: number
  type: 'snake' | 'ladder'
}

export interface BoardProps {
  /** playerId → square. 0 means not on the board yet. */
  positions?: Record<number, number>
  players?: { id: 0 | 1 | 2 | 3 }[]
  /** Snakes and ladders the current player could reach with the next roll */
  predictions?: BoardPrediction[]
  /** How long a token takes to reach its square */
  moveMs?: number
  theme?: BoardTheme
  snakes?: SnakeData[]
  ladders?: LadderData[]
}

/** Token size and places for one, two, or more players on the same square, in percent of the board */
const SEATS: { size: number; places: [number, number][] }[] = [
  { size: 6.8, places: [[0, 0]] },
  { size: 5, places: [[-2.3, 0.5], [2.3, 0.5]] },
  { size: 4.6, places: [[-2.3, -2.1], [2.3, -2.1], [-2.3, 2.3], [2.3, 2.3]] },
]

/**
 * The game board, drawn with HTML squares and no image. It fills the width of its parent,
 * and everything inside scales with it.
 */
export default function Board({
  positions = {},
  players = [],
  predictions = [],
  moveMs = 160,
  theme = DEFAULT_THEME,
  snakes = SNAKES,
  ladders = LADDERS,
}: BoardProps) {
  const halo = `0 0 0.35cqw ${theme.light}, 0 0 0.35cqw ${theme.light}, 0 0 0.6cqw ${theme.light}`
  const onBoard = players.filter((p) => positions[p.id] > 0)

  return (
    <div className="@container aspect-square w-full select-none">
      <div className="h-full w-full rounded-[1.6cqw] p-[1.6cqw]" style={{ backgroundColor: theme.frame }}>
        <div className="relative h-full w-full">
          <div aria-hidden="true" className="grid h-full w-full grid-cols-10 grid-rows-10 overflow-hidden rounded-[0.6cqw]">
            {SQUARES_FROM_TOP.map((cell) => {
              const { col, row } = squarePlace(cell)
              const reach = predictions.find((p) => p.targetCell === cell)
              return (
                <div
                  key={cell}
                  style={{ backgroundColor: (col + row) % 2 ? theme.light : theme.dark, color: theme.number, textShadow: halo }}
                  className="relative min-h-0 min-w-0"
                >
                  {/* The number comes from CSS, so search engines don't read 100 numbers as page text */}
                  <span
                    data-n={cell}
                    className="absolute left-[0.7cqw] top-[0.5cqw] z-20 text-[2.7cqw] font-bold leading-none before:content-[attr(data-n)]"
                  />
                  {cell === 100 && <Trophy className="absolute bottom-[1.2cqw] left-1/2 h-[4.6cqw] w-[4.6cqw] -translate-x-1/2" strokeWidth={2} />}
                  {reach && (
                    <span className={`absolute inset-0 z-20 flex items-end justify-center border-[max(2px,0.5cqw)] pb-[0.3cqw] text-[max(8px,1.9cqw)] font-bold leading-none ${reach.type === 'ladder' ? 'border-[#1f9d4d]' : 'border-[#d9342b]'}`}>
                      Roll {reach.diceValue}
                    </span>
                  )}
                </div>
              )
            })}
          </div>

          <svg
            viewBox="0 0 1000 1000"
            role="img"
            aria-label={`Snake and Ladder board with 100 squares, ${snakes.length} snakes and ${ladders.length} ladders`}
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          >
            {ladders.map((l) => (
              <Ladder key={l.bottom} from={l.bottom} to={l.top} color={theme.ladder} outline={theme.outline} />
            ))}
            {snakes.map((s, i) => (
              <Snake key={s.head} head={s.head} tail={s.tail} color={theme.snakes[i % 3]} outline={theme.outline} />
            ))}
          </svg>

          {onBoard.map((player) => {
            const here = onBoard.filter((p) => positions[p.id] === positions[player.id])
            const { size, places } = SEATS[Math.min(here.length, 3) - 1]
            const [dx, dy] = places[here.indexOf(player)]
            const { x, y } = squareCentre(positions[player.id])
            return (
              <div
                key={player.id}
                style={{ left: `${x / 10 + dx}%`, top: `${y / 10 + dy}%`, width: `${size}%`, transitionDuration: `${moveMs}ms` }}
                className="absolute z-30 -translate-x-1/2 -translate-y-1/2 transition-[left,top,width] ease-in-out motion-reduce:transition-none"
              >
                <PlayerToken playerId={player.id} className="h-auto w-full" />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
