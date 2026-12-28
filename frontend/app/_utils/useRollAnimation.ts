'use client'

import { useCallback, useState } from 'react'
import { soundManager } from './sound'

const STEP_MS = 180
const SLIDE_PAUSE_MS = 380
const SETTLE_MS = 220
/** Travel time along a snake or ladder */
export const SLIDE_MS = 650

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export type VisualState =
  | { type: 'idle' }
  | { type: 'stepping'; playerId: string; pos: number }
  | { type: 'sliding'; playerId: string; toCell: number }

/** Plays a roll whose result is already known: step cell by cell, then slide on a snake or ladder. */
export function useRollAnimation() {
  const [visualState, setVisualState] = useState<VisualState>({ type: 'idle' })

  const animateRoll = useCallback(async (pid: string, oldPos: number, rollVal: number, targetPos: number) => {
    if (targetPos !== oldPos) {
      if (oldPos === 0) {
        soundManager.play('firstSix')
        setVisualState({ type: 'stepping', playerId: pid, pos: 1 })
        await wait(500)
      } else {
        const rawDest = oldPos + rollVal
        for (let p = oldPos + 1; p <= rawDest; p++) {
          setVisualState({ type: 'stepping', playerId: pid, pos: p })
          soundManager.play('step')
          await wait(STEP_MS)
        }

        if (targetPos !== rawDest) {
          await wait(SLIDE_PAUSE_MS)
          soundManager.play(targetPos > rawDest ? 'ladder' : 'snake')
          setVisualState({ type: 'sliding', playerId: pid, toCell: targetPos })
          await wait(SLIDE_MS)
        }
      }
    }
    await wait(SETTLE_MS)
  }, [])

  const clearVisual = useCallback(() => setVisualState({ type: 'idle' }), [])
  return { visualState, animateRoll, clearVisual }
}
