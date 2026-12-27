import React from 'react'
import { squareCentre } from '@/lib/boardLayout'

const NECK = 15 // half the body width behind the head
const TAIL = 3
const CURVE = 150 // roughly one bend for this much length

export interface SnakeProps {
  /** Square with the head, where a player lands */
  head: number
  /** Square with the end of the tail, where the player slides to */
  tail: number
  color?: string
  /** Colour of the spots along the back */
  spots?: string
  outline?: string
}

const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`

/** Body outline and spots, drawn along the x axis from the head at 0. */
function body(length: number, bendFirst: 1 | -1) {
  const bends = Math.max(2, Math.round(length / CURVE))
  const height = Math.min(34, length * 0.16) * bendFirst
  const wave = (t: number) => height * Math.sin(Math.PI * bends * t)
  const slope = (t: number) => (height * Math.PI * bends * Math.cos(Math.PI * bends * t)) / length

  const samples = bends * 12
  const left: string[] = []
  const right: string[] = []
  for (let i = 0; i <= samples; i++) {
    const t = i / samples
    // Stays thick for most of the body, then narrows to the tail
    const half = TAIL + (NECK - TAIL) * (1 - t ** 2.4)
    const tilt = Math.atan(slope(t))
    const dx = -Math.sin(tilt) * half
    const dy = Math.cos(tilt) * half
    left.push(at(t * length + dx, wave(t) + dy))
    right.push(at(t * length - dx, wave(t) - dy))
  }

  const count = Math.max(2, Math.round(length / 48))
  const spots = Array.from({ length: count }, (_, i) => {
    const t = (i + 1) / (count + 1)
    return { x: t * length, y: wave(t), size: 1 - t * 0.6, tilt: (Math.atan(slope(t)) * 180) / Math.PI }
  })
  return {
    outline: `M ${left.join(' L ')} A ${TAIL} ${TAIL} 0 0 0 ${right.reverse().join(' L ')} Z`,
    spots,
    headTilt: (Math.atan(slope(0)) * 180) / Math.PI,
  }
}

/** A snake between any two squares. The body bends to fit the distance between the head and the tail. Use inside a board SVG. */
export default function Snake({ head, tail, color = '#2f7d4f', spots = 'rgba(0,0,0,0.25)', outline = '#14301f' }: SnakeProps) {
  const a = squareCentre(head)
  const b = squareCentre(tail)
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const shape = body(length, head % 2 ? 1 : -1)
  return (
    <g transform={`translate(${a.x} ${a.y}) rotate(${angle.toFixed(2)})`}>
      <path d={shape.outline} fill={color} stroke={outline} strokeWidth={4} strokeLinejoin="round" />
      {shape.spots.map((s) => (
        <ellipse
          key={s.x}
          rx={(11 * s.size).toFixed(1)}
          ry={(6.5 * s.size).toFixed(1)}
          fill={spots}
          transform={`translate(${at(s.x, s.y)}) rotate(${s.tilt.toFixed(1)})`}
        />
      ))}
      <g transform={`rotate(${shape.headTilt.toFixed(1)})`}>
        <path d="M -30 0 H -44 M -44 0 l -8 -7 M -44 0 l -8 7" fill="none" stroke="#c62828" strokeWidth={3.5} strokeLinecap="round" />
        <path d="M 22 -15 C 8 -26 -16 -25 -28 -11 C -34 -4 -34 4 -28 11 C -16 25 8 26 22 15 Z" fill={color} stroke={outline} strokeWidth={4} strokeLinejoin="round" />
        {/* Hides the outline where the head meets the body */}
        <path d="M 12 -13 H 30 V 13 H 12 Z" fill={color} />
        {[-13, 13].map((y) => (
          <g key={y}>
            <circle cx={-6} cy={y} r={8} fill="#fff" stroke={outline} strokeWidth={2.5} />
            <circle cx={-9} cy={y} r={3.8} fill="#111" />
          </g>
        ))}
      </g>
    </g>
  )
}
