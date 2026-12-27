'use client'

import React, { useMemo, useState } from 'react'
import BoardDrawing, { CutOuts } from './BoardDrawing'
import { ladderMap, snakeMap } from '@/app/data/boardData'
import { averageRolls, type Jumps } from '@/lib/boardOdds'

const OUR_BOARD: Jumps = { ...ladderMap, ...snakeMap }
const MAX_JUMPS = 24

/** Why a snake or ladder can't go there, or null if it can. */
function problemWith(from: number, to: number, jumps: Jumps): string | null {
  const isSquare = (n: number) => Number.isInteger(n) && n >= 1 && n <= 100
  if (!isSquare(from) || !isSquare(to)) return 'Use whole numbers from 1 to 100.'
  if (from === 1 || from === 100) return 'A snake or ladder can’t begin on square 1 or 100.'
  if (Math.floor((from - 1) / 10) === Math.floor((to - 1) / 10)) return 'Choose two squares in different rows.'
  if (jumps[from] !== undefined) return `Square ${from} already has a snake or ladder.`
  if (jumps[to] !== undefined) return `Square ${to} is where another one begins.`
  if (Object.values(jumps).includes(from)) return `Square ${from} is where another one ends.`
  if (Object.keys(jumps).length >= MAX_JUMPS) return 'The board is full. Remove one first.'
  return null
}

function randomBoard(): Jumps {
  const pick = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))
  for (;;) {
    const jumps: Jumps = {}
    const add = (count: number, make: () => [number, number]) => {
      for (let added = 0; added < count;) {
        const [from, to] = make()
        const taken = Object.values(jumps).includes(to)
        if (!taken && !problemWith(from, to, jumps)) { jumps[from] = to; added++ }
      }
    }
    add(7, () => { const from = pick(2, 80); return [from, pick(from + 8, Math.min(99, from + 45))] })
    add(8, () => { const from = pick(20, 99); return [from, pick(Math.max(2, from - 50), from - 8)] })
    // Skip the few boards that would never end
    if ((averageRolls(jumps) ?? Infinity) < 90) return jumps
  }
}

const BUTTON = 'cursor-pointer rounded-lg border border-secondary-600 bg-secondary-800 px-4 py-2.5 text-sm font-bold text-secondary-100 hover:bg-secondary-700'
const INPUT = 'block w-24 rounded-lg border border-secondary-700 bg-secondary-900 px-3 py-2.5 text-base text-secondary-100'

export default function BoardMaker() {
  const [jumps, setJumps] = useState<Jumps>(OUR_BOARD)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [withPieces, setWithPieces] = useState(true)

  const average = useMemo(() => averageRolls(jumps), [jumps])
  const list = Object.entries(jumps).map(([start, end]) => ({ start: Number(start), end }))

  const change = (next: Jumps) => { setJumps(next); setError(null) }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const problem = problemWith(Number(from), Number(to), jumps)
    if (problem) { setError(problem); return }
    change({ ...jumps, [Number(from)]: Number(to) })
    setFrom('')
    setTo('')
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] print:block">
      <div className="order-2 lg:order-1">
        <div className="mx-auto max-w-xl overflow-hidden rounded-lg print:max-w-none print:rounded-none">
          <BoardDrawing jumps={jumps} />
        </div>
        <p className="hidden pt-3 text-center text-xs text-black print:block">
          Roll one dice. Climb ladders, slide down snakes. Land exactly on 100 to win. www.snakeladder.me
        </p>
        {withPieces && (
          <div className="mx-auto mt-6 max-w-xl overflow-hidden rounded-lg print:mt-0 print:max-w-none print:break-before-page print:rounded-none">
            <CutOuts />
          </div>
        )}
      </div>

      <div className="order-1 space-y-6 lg:order-2 print:hidden">
        <button type="button" onClick={() => window.print()} className="w-full cursor-pointer rounded-xl border-0 bg-primary-600 px-6 py-4 text-base font-bold text-white hover:bg-primary-500">
          Print this board
        </button>
        <label className="flex cursor-pointer items-center gap-3 text-sm text-secondary-300">
          <input type="checkbox" checked={withPieces} onChange={(e) => setWithPieces(e.target.checked)} className="h-5 w-5 accent-primary-500" />
          Add a page with a paper dice and counters
        </label>

        <div>
          <p className="m-0 mb-2 text-sm font-bold text-secondary-200">Start from</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => change(OUR_BOARD)} className={BUTTON}>Our board</button>
            <button type="button" onClick={() => change(randomBoard())} className={BUTTON}>Random</button>
            <button type="button" onClick={() => change({})} className={BUTTON}>Blank</button>
          </div>
        </div>

        <form onSubmit={handleAdd}>
          <p className="m-0 mb-1 text-sm font-bold text-secondary-200">Add a snake or ladder</p>
          <p className="m-0 mb-3 text-sm text-secondary-400">Going up makes a ladder. Going down makes a snake.</p>
          <div className="flex items-end gap-2">
            <label className="text-sm text-secondary-300">From
              <input inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value)} required className={INPUT} />
            </label>
            <label className="text-sm text-secondary-300">To
              <input inputMode="numeric" value={to} onChange={(e) => setTo(e.target.value)} required className={INPUT} />
            </label>
            <button type="submit" className={BUTTON}>Add</button>
          </div>
          {error && <p role="alert" className="mt-2 mb-0 text-sm text-primary-400">{error}</p>}
        </form>

        {list.length > 0 && (
          <div>
            <p className="m-0 mb-2 text-sm font-bold text-secondary-200">On the board (tap to remove)</p>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {list.map(({ start, end }) => (
                <li key={start}>
                  <button
                    type="button"
                    aria-label={`Remove the ${end > start ? 'ladder' : 'snake'} from ${start} to ${end}`}
                    onClick={() => change(Object.fromEntries(Object.entries(jumps).filter(([s]) => Number(s) !== start)))}
                    className="cursor-pointer rounded-full border border-secondary-700 bg-transparent px-3 py-1.5 text-sm text-secondary-300 tabular-nums hover:border-primary-500"
                  >
                    {end > start ? '🪜' : '🐍'} {start} → {end}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p aria-live="polite" className="m-0 rounded-lg border border-secondary-700 p-4 text-sm leading-relaxed text-secondary-300">
          {average === null ? (
            'Nobody can finish this board, because snakes block the way. Remove one.'
          ) : (
            <>On this board, one player needs <strong className="text-secondary-100">{average.toFixed(0)} rolls on average</strong> to reach 100.</>
          )}
        </p>
      </div>
    </div>
  )
}
