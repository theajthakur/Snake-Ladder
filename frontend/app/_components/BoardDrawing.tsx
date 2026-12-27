import React from 'react'
import type { Jumps } from '@/lib/boardOdds'

const SIZE = 100 // one square, in SVG units
const SNAKE_COLORS = ['#2f7d4f', '#8a4fa3', '#c2533c', '#2b6f9e']

/** Middle of a square. Rows run left to right, then right to left, from the bottom. */
function centre(cell: number): [number, number] {
  const row = Math.floor((cell - 1) / 10)
  const step = (cell - 1) % 10
  const col = row % 2 === 0 ? step : 9 - step
  return [(col + 0.5) * SIZE, (9 - row + 0.5) * SIZE]
}

function Ladder({ from, to }: { from: number; to: number }) {
  const [x1, y1] = centre(from)
  const [x2, y2] = centre(to)
  const length = Math.hypot(x2 - x1, y2 - y1)
  const rungs = Math.max(2, Math.round(length / 45))
  return (
    <g transform={`translate(${x1} ${y1}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`} stroke="#8a5a1c" strokeLinecap="round">
      {[-14, 14].map((y) => <line key={y} x1={0} y1={y} x2={length} y2={y} strokeWidth={8} />)}
      {Array.from({ length: rungs }, (_, i) => {
        const x = ((i + 0.5) / rungs) * length
        return <line key={i} x1={x} y1={-14} x2={x} y2={14} strokeWidth={6} />
      })}
    </g>
  )
}

function Snake({ from, to, color }: { from: number; to: number; color: string }) {
  const [x1, y1] = centre(from)
  const [x2, y2] = centre(to)
  const length = Math.hypot(x2 - x1, y2 - y1)
  const waves = Math.max(2, Math.round(length / 130))
  const part = length / waves
  const body = Array.from({ length: waves }, (_, i) => `q ${part / 2} ${i % 2 ? -44 : 44} ${part} 0`).join(' ')
  return (
    <g transform={`translate(${x1} ${y1}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`}>
      <path d={`M 0 0 ${body}`} fill="none" stroke={color} strokeWidth={15} strokeLinecap="round" />
      <path d="M -20 0 l -14 0 m 0 0 l -8 -6 m 8 6 l -8 6" fill="none" stroke="#b3261e" strokeWidth={3} />
      <ellipse cx={-4} cy={0} rx={20} ry={15} fill={color} />
      <circle cx={-9} cy={-6} r={4} fill="#fff" /><circle cx={-9} cy={6} r={4} fill="#fff" />
      <circle cx={-10} cy={-6} r={2} fill="#111" /><circle cx={-10} cy={6} r={2} fill="#111" />
    </g>
  )
}

/** A Snake and Ladder board drawn for paper, for any set of snakes and ladders. */
export default function BoardDrawing({ jumps }: { jumps: Jumps }) {
  const entries = Object.entries(jumps).map(([from, to]) => [Number(from), to])
  const ladders = entries.filter(([from, to]) => to > from)
  const snakes = entries.filter(([from, to]) => to < from)
  return (
    <svg
      viewBox="-4 -4 1008 1008"
      role="img"
      aria-label={`Snake and Ladder board. Snakes: ${snakes.length}. Ladders: ${ladders.length}.`}
      className="block h-auto w-full bg-white"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {Array.from({ length: 100 }, (_, i) => {
        const cell = i + 1
        const [x, y] = centre(cell)
        const even = (Math.floor(x / SIZE) + Math.floor(y / SIZE)) % 2 === 0
        return (
          <g key={cell}>
            <rect x={x - 50} y={y - 50} width={SIZE} height={SIZE} fill={cell === 100 ? '#ffd54a' : even ? '#fff4d6' : '#ffffff'} stroke="#444" strokeWidth={2} />
            {cell === 1 && <text x={x} y={y + 38} fontSize={20} textAnchor="middle" fontFamily="Arial, sans-serif" fill="#222">START</text>}
            {cell === 100 && <text x={x} y={y + 38} fontSize={20} textAnchor="middle" fontFamily="Arial, sans-serif" fill="#222">FINISH</text>}
          </g>
        )
      })}
      <g opacity={0.92}>
        {ladders.map(([from, to]) => <Ladder key={from} from={from} to={to} />)}
        {snakes.map(([from, to], i) => <Snake key={from} from={from} to={to} color={SNAKE_COLORS[i % SNAKE_COLORS.length]} />)}
      </g>
      {/* Numbers go on top, with a white edge, so a snake never hides one */}
      <g fontSize={24} fontWeight={700} fontFamily="Arial, sans-serif" fill="#222" stroke="#fff" strokeWidth={5} paintOrder="stroke">
        {Array.from({ length: 100 }, (_, i) => {
          const [x, y] = centre(i + 1)
          return <text key={i} x={x - 42} y={y - 22}>{i + 1}</text>
        })}
      </g>
    </svg>
  )
}

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 25], [28, 50], [28, 75], [72, 25], [72, 50], [72, 75]],
}
/** Opposite faces add up to 7 when folded */
const NET: [number, number, number][] = [[1, 0, 1], [0, 1, 2], [1, 1, 3], [2, 1, 5], [3, 1, 4], [1, 2, 6]]

/** Counters and a dice to cut out, for people who have only paper. */
export function CutOuts() {
  return (
    <svg viewBox="0 -20 760 370" role="img" aria-label="Four counters and a paper dice to cut out" className="block h-auto w-full bg-white" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
      <g fill="#fff" stroke="#444" strokeWidth={2}>
        {/* Glue tabs */}
        <path d="M100 10 l14 -22 h72 l14 22 M100 310 l14 22 h72 l14 -22 M100 10 l-22 14 v72 l22 14 M200 10 l22 14 v72 l-22 14 M100 210 l-22 14 v72 l22 14 M200 210 l22 14 v72 l-22 14 M400 110 l22 14 v72 l-22 14" transform="translate(10 0)" strokeDasharray="5 5" />
        {NET.map(([col, row, face]) => (
          <g key={face} transform={`translate(${col * 100 + 10} ${row * 100 + 10})`}>
            <rect width={100} height={100} />
            {PIPS[face].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={9} fill="#222" stroke="none" />)}
          </g>
        ))}
      </g>
      {['#d64545', '#2f6fd6', '#2f9e58', '#e0a100'].map((color, i) => (
        <g key={color} transform={`translate(${530 + (i % 2) * 130} ${90 + Math.floor(i / 2) * 130})`}>
          <circle r={48} fill={color} stroke="#222" strokeWidth={2} />
          <text textAnchor="middle" y={13} fontSize={38} fontWeight={700} fill="#fff" fontFamily="Arial, sans-serif">{i + 1}</text>
        </g>
      ))}
    </svg>
  )
}
