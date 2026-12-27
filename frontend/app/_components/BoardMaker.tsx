'use client'

import React, { useMemo, useState } from 'react'
import BoardDrawing, { CutOuts } from './BoardDrawing'
import { buttonClass } from './GamingButton'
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

const BUTTON = 'min-h-12 cursor-pointer rounded-lg border border-ink-muted bg-white px-5 text-base font-bold text-ink hover:bg-secondary-50'
const INPUT = 'mt-2 block min-h-12 w-full rounded-lg border border-ink-muted bg-white px-3 text-base'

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
    <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-20 print:block">
      <div className="order-2 lg:order-1">
        <div className="mx-auto max-w-2xl overflow-hidden print:max-w-none">
          <BoardDrawing jumps={jumps} />
        </div>
        <p className="hidden pt-3 text-center text-xs text-black print:block">
          Roll one dice. Climb ladders, slide down snakes. Land exactly on 100 to win. www.snakeladder.me
        </p>
        {withPieces && (
          <div className="mx-auto mt-10 max-w-2xl overflow-hidden print:mt-0 print:max-w-none print:break-before-page">
            <CutOuts />
          </div>
        )}
      </div>

      <div className="order-1 space-y-10 text-base lg:order-2 print:hidden">
        <div>
          <button type="button" onClick={() => window.print()} className={`${buttonClass('primary', 'xl')} w-full`}>Print this board</button>
          <label className="mt-4 flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={withPieces} onChange={(e) => setWithPieces(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-link" />
            Add a page with a paper dice and counters
          </label>
        </div>

        <div>
          <p className="mb-3 font-bold">Start from</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => change(OUR_BOARD)} className={BUTTON}>Our board</button>
            <button type="button" onClick={() => change(randomBoard())} className={BUTTON}>Random</button>
            <button type="button" onClick={() => change({})} className={BUTTON}>Blank</button>
          </div>
        </div>

        <p aria-live="polite" className="leading-relaxed">
          {average === null ? (
            'Nobody can finish this board, because snakes block the way. Remove one.'
          ) : (
            <>On this board, one player needs <strong>{average.toFixed(0)} rolls on average</strong> to reach 100.</>
          )}
        </p>

        <form onSubmit={handleAdd}>
          <p className="mb-1 font-bold">Add a snake or ladder</p>
          <p className="mb-4 text-ink-muted">Going up makes a ladder. Going down makes a snake.</p>
          <div className="flex items-end gap-3">
            <label className="flex-1">From
              <input inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value)} required className={INPUT} />
            </label>
            <label className="flex-1">To
              <input inputMode="numeric" value={to} onChange={(e) => setTo(e.target.value)} required className={INPUT} />
            </label>
            <button type="submit" className={BUTTON}>Add</button>
          </div>
          {error && <p role="alert" className="mb-0 mt-3 text-[#b3261e]">{error}</p>}
        </form>

        {list.length > 0 && (
          <details>
            <summary className="cursor-pointer font-bold">Remove a snake or ladder ({list.length})</summary>
            <ul className="mt-3 list-none divide-y divide-line p-0">
              {list.map(({ start, end }) => (
                <li key={start} className="flex items-center justify-between gap-4 py-2 tabular-nums">
                  {end > start ? 'Ladder' : 'Snake'} from {start} to {end}
                  <button
                    type="button"
                    aria-label={`Remove the ${end > start ? 'ladder' : 'snake'} from ${start} to ${end}`}
                    onClick={() => change(Object.fromEntries(Object.entries(jumps).filter(([s]) => Number(s) !== start)))}
                    className="min-h-11 cursor-pointer border-0 bg-transparent px-2 text-base text-link underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  )
}
