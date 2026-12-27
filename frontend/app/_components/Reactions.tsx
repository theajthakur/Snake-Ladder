'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { PLAYERS } from '@/app/data/players'
import { REACTIONS, type ReactionKey } from '@/lib/reactions'

const SHOW_MS = 2800
const COOLDOWN_MS = 1000
const MAX_SHOWN = 4

interface ShownReaction {
  id: number
  playerId: 0 | 1 | 2 | 3
  name: string
  emoji: string
}

/** Reactions currently on screen. Each one disappears by itself. */
export function useReactionFeed() {
  const [shown, setShown] = useState<ShownReaction[]>([])
  const nextId = useRef(0)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())

  useEffect(() => {
    const active = timers.current
    return () => active.forEach(clearTimeout)
  }, [])

  const show = useCallback((reaction: Omit<ShownReaction, 'id'>) => {
    const id = nextId.current++
    setShown((list) => [...list, { ...reaction, id }].slice(-MAX_SHOWN))
    const timer = setTimeout(() => {
      timers.current.delete(timer)
      setShown((list) => list.filter((r) => r.id !== id))
    }, SHOW_MS)
    timers.current.add(timer)
  }, [])

  return { shown, show }
}

/** Speech bubbles over the board, newest last. */
export function ReactionFeed({ shown }: { shown: ShownReaction[] }) {
  return (
    <div
      aria-live="polite"
      className="absolute top-4 right-4 z-[1001] flex flex-col items-end gap-1.5 pointer-events-none select-none"
    >
      {shown.map((r) => (
        <div
          key={r.id}
          style={{ borderColor: PLAYERS[r.playerId].color }}
          className="reaction-pop flex items-center gap-2 bg-secondary-900 border-2 rounded-2xl pl-3 pr-2.5 py-1 shadow-md"
        >
          <span className="text-xs font-bold text-secondary-100 max-w-[110px] truncate">{r.name}</span>
          <span className="text-2xl leading-none">{r.emoji}</span>
        </div>
      ))}
    </div>
  )
}

export function ReactionBar({ onReact, className = '' }: { onReact: (key: ReactionKey) => void; className?: string }) {
  const [cooling, setCooling] = useState(false)

  useEffect(() => {
    if (!cooling) return
    const timer = setTimeout(() => setCooling(false), COOLDOWN_MS)
    return () => clearTimeout(timer)
  }, [cooling])

  return (
    <div role="group" aria-label="Send a reaction" className={`flex gap-2 ${className}`}>
      {REACTIONS.map((r) => (
        <button
          key={r.key}
          type="button"
          aria-label={r.label}
          title={r.label}
          disabled={cooling}
          onClick={() => { setCooling(true); onReact(r.key) }}
          className="flex-1 h-11 text-xl leading-none bg-secondary-800 hover:bg-secondary-700 border border-secondary-700 rounded-xl cursor-pointer transition active:scale-90 disabled:opacity-50"
        >
          {r.emoji}
        </button>
      ))}
    </div>
  )
}
