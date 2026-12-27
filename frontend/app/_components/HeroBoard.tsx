'use client'

import React, { useEffect, useState } from 'react'
import PlayerToken from './PlayerToken'
import { ladderMap, snakeMap } from '@/app/data/boardData'
import { LAST_CELL, squareAfterRoll } from '@/lib/boardOdds'

const TURN_MS = 1300
const JUMPS = { ...snakeMap, ...ladderMap }

interface Demo {
  /** Square of the red and the blue token */
  squares: [number, number]
  turn: 0 | 1
}

/** Middle of a square, as a percentage of the board. The yellow frame takes 2.5% on each side. */
function centre(cell: number): { left: string; top: string } {
  const row = Math.floor((cell - 1) / 10)
  const step = (cell - 1) % 10
  const col = row % 2 === 0 ? step : 9 - step
  return { left: `${2.5 + (col + 0.5) * 9.5}%`, top: `${2.5 + (9.5 - row) * 9.5}%` }
}

/** Moves one token. A token that stopped on a snake or ladder travels along it first. */
function nextMove({ squares, turn }: Demo): Demo {
  if (squares.includes(LAST_CELL)) return { squares: [1, 1], turn: 0 }
  const waiting = squares.findIndex((square) => JUMPS[square] !== undefined)
  const mover = waiting >= 0 ? waiting : turn
  const next: [number, number] = [...squares]
  next[mover] = waiting >= 0
    ? JUMPS[squares[mover]]
    : squareAfterRoll(squares[mover], Math.floor(Math.random() * 6) + 1, {})
  return { squares: next, turn: mover === 0 ? 1 : 0 }
}

/** The real game board, with two tokens playing a game on it. */
export default function HeroBoard() {
  const [demo, setDemo] = useState<Demo>({ squares: [23, 37], turn: 0 })

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setDemo(nextMove), TURN_MS)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="relative aspect-square w-full">
      {/* eslint-disable-next-line @next/next/no-img-element -- already a small AVIF, shared with the game */}
      <img
        src="/bg.avif"
        alt="Snake and Ladder board with 100 numbered squares, 8 snakes and 6 ladders"
        width={740}
        height={740}
        fetchPriority="high"
        className="block h-full w-full rounded-lg"
      />
      {demo.squares.map((square, i) => (
        <div
          key={i}
          aria-hidden="true"
          style={centre(square)}
          className={`absolute w-[7.5%] -translate-y-1/2 transition-[left,top] duration-700 ease-in-out ${i === 0 ? '-translate-x-[62%]' : '-translate-x-[38%]'}`}
        >
          <PlayerToken playerId={i as 0 | 1} className="h-auto w-full" />
        </div>
      ))}
    </div>
  )
}
