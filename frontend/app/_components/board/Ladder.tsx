import React from 'react'
import { squareCentre } from '@/lib/boardLayout'

const HALF_WIDTH = 17
const OVERHANG = 14
const RUNG_GAP = 36

export interface LadderProps {
  /** Square at the bottom of the ladder */
  from: number
  /** Square at the top of the ladder */
  to: number
  color?: string
  outline?: string
}

/** A ladder between any two squares. Its length, angle and number of rungs come from the two ends. Use inside a board SVG. */
export default function Ladder({ from, to, color = '#8a5a1c', outline = '#3d270b' }: LadderProps) {
  const a = squareCentre(from)
  const b = squareCentre(to)
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const rungs = Math.max(2, Math.round(length / RUNG_GAP))
  const rails = `M ${-OVERHANG} ${-HALF_WIDTH} H ${(length + OVERHANG).toFixed(1)} M ${-OVERHANG} ${HALF_WIDTH} H ${(length + OVERHANG).toFixed(1)}`
  const steps = Array.from({ length: rungs }, (_, i) =>
    `M ${(((i + 0.5) / rungs) * length).toFixed(1)} ${-HALF_WIDTH} V ${HALF_WIDTH}`).join(' ')
  return (
    <g transform={`translate(${a.x} ${a.y}) rotate(${angle.toFixed(2)})`} fill="none" strokeLinecap="round">
      <path d={steps} stroke={outline} strokeWidth={11} />
      <path d={rails} stroke={outline} strokeWidth={14} />
      <path d={steps} stroke={color} strokeWidth={6} />
      <path d={rails} stroke={color} strokeWidth={8} />
    </g>
  )
}
