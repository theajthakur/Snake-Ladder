'use client'

/**
 * DiceRoller.tsx
 *
 * The dice and whose turn it is.
 *
 * Animation strategy (RACE-CONDITION FREE):
 *  - When rolling=true  → CSS-only overlay cycles through all 6 faces (pure keyframes,
 *                         zero React state mutations, zero setInterval)
 *  - When rolling=false → overlay unmounts; underlying SVG shows EXACT `value` from props
 *
 * The actual die face is always driven by the `value` prop.
 * No internal display-state that can race with React's scheduler.
 */
import React, { useEffect } from 'react'
import { PLAYERS } from '@/app/data/players'
import type { GamePlayer } from '@/app/_store/gameStore'

// ── Dot positions per face (0-1 fractions of 100×100 viewBox) ───────────────
const DOTS: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [[0.72, 0.28], [0.28, 0.72]],
  3: [[0.72, 0.28], [0.5,  0.5 ], [0.28, 0.72]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.28, 0.28], [0.72, 0.28], [0.5,  0.5 ], [0.28, 0.72], [0.72, 0.72]],
  6: [
    [0.28, 0.22], [0.28, 0.5], [0.28, 0.78],
    [0.72, 0.22], [0.72, 0.5], [0.72, 0.78],
  ],
}

const FACE_COUNT  = 6
const CYCLE_MS    = 360          // one full 1→2→3→4→5→6 cycle in ms
const STEP_FRAC   = 100 / FACE_COUNT  // each face is visible for 16.67% of cycle

// ── A single face in SVG ─────────────────────────────────────────────────────
function Face({
  face,
  color,
  size,
  style,
}: {
  face: number
  color: string
  size: number
  style?: React.CSSProperties
}) {
  const dots = DOTS[face] ?? DOTS[1]
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ display: 'block', borderRadius: '18%', ...style }}
    >
      <rect x="2" y="2" width="96" height="96" rx="18" ry="18"
        fill="var(--color-secondary-900)"
        stroke={color}
        strokeWidth="3.5"
      />
      {dots.map(([fx, fy], i) => (
        <circle key={i} cx={fx * 100} cy={fy * 100} r={7} fill={color} />
      ))}
    </svg>
  )
}

// ── CSS-only rolling overlay: 6 faces staggered with animation-delay ─────────
function RollingOverlay({ color, size }: { color: string; size: number }) {
  const cycleSec = CYCLE_MS / 1000

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      {/* keyframes: each face visible for 1/6 of cycle then hidden */}
      <style>{`
        @keyframes _df_show {
          0%                       { opacity: 1; }
          ${STEP_FRAC.toFixed(4)}% { opacity: 0; }
          100%                     { opacity: 0; }
        }
      `}</style>

      {[1, 2, 3, 4, 5, 6].map((face) => (
        <Face
          key={face}
          face={face}
          color={color}
          size={size}
          style={{
            position: face === 1 ? 'relative' : 'absolute',
            top: 0,
            left: 0,
            opacity: 0,
            animation: `_df_show ${cycleSec}s steps(1, end) infinite`,
            animationDelay: `${(((face - 1) / FACE_COUNT) * CYCLE_MS) / 1000}s`,
          }}
        />
      ))}
    </div>
  )
}

// ── DiceRoller panel ─────────────────────────────────────────────────────────
export interface DiceRollerProps {
  currentPlayer: GamePlayer
  /** Exact dice value from the API — shown immediately when rolling=false */
  value: number
  /** True while API call is in flight — shows CSS rolling animation */
  rolling: boolean
  onRoll: () => void
  /** The current player rolled a 6 and goes again */
  extraRoll?: boolean
  /** Shown while the dice can't be tapped */
  waitText?: string
  disabled?: boolean
  /** Readable from the back of a classroom */
  big?: boolean
}

export default function DiceRoller({
  currentPlayer,
  value,
  rolling,
  onRoll,
  extraRoll = false,
  waitText = 'Wait for your turn',
  disabled = false,
  big = false,
}: DiceRollerProps) {
  const config     = PLAYERS[currentPlayer.id]
  const isDisabled = rolling || disabled
  const size       = big ? 180 : 100

  // Space-bar listener
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // In an open settings window, Space picks an option
      if (document.querySelector('dialog[open]')) return
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault()
        if (!rolling && !disabled) onRoll()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onRoll, rolling, disabled])

  return (
    <div className="flex w-full flex-col items-center gap-3 text-center">
      <p className={`max-w-full truncate font-bold ${big ? 'text-2xl lg:text-4xl' : 'text-base'}`} style={{ color: config.color }}>{currentPlayer.name}</p>
      <button
        id="roll-dice-btn"
        type="button"
        onClick={onRoll}
        disabled={isDisabled}
        aria-label="Roll the dice"
        className="rounded-[18%] border-0 bg-transparent p-0 transition-transform enabled:cursor-pointer enabled:hover:scale-105 enabled:active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {rolling ? (
          <RollingOverlay color={config.color} size={size} />
        ) : (
          <Face face={Math.min(6, Math.max(1, value || 1))} color={config.color} size={size} />
        )}
      </button>
      <p className={`text-secondary-400 ${big ? 'text-lg lg:text-2xl' : 'text-sm'}`}>
        {rolling ? 'Rolling...' : disabled ? (extraRoll ? 'A 6 means another roll' : waitText) : extraRoll ? 'You rolled a 6. Roll again!' : (
          <>Tap the dice<span className="hidden lg:inline"> or press Space</span></>
        )}
      </p>
    </div>
  )
}
