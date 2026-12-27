'use client'

import React, { useEffect, useState } from 'react'
import Board from './board/Board'
import { ladderMap, snakeMap } from '@/app/data/boardData'
import { LAST_CELL, squareAfterRoll } from '@/lib/boardOdds'

const TURN_MS = 1300
const JUMPS = { ...snakeMap, ...ladderMap }
const PLAYERS: { id: 0 | 1 }[] = [{ id: 0 }, { id: 1 }]

interface Demo {
  /** Square of the red and the blue token */
  squares: [number, number]
  turn: 0 | 1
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

  return <Board players={PLAYERS} positions={{ 0: demo.squares[0], 1: demo.squares[1] }} moveMs={700} />
}
