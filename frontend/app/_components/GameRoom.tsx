'use client'

import React from 'react'
import { Home, Maximize } from 'lucide-react'
import Board, { type BoardProps } from '@/app/_components/board/Board'
import GameSettings from '@/app/_components/GameSettings'
import SoundToggleButton from '@/app/_components/SoundToggleButton'
import { useBoardTheme } from '@/app/_utils/useBoardTheme'
import { roomStyle } from '@/lib/boardThemes'

const TOOL = 'flex h-11 w-11 items-center justify-center rounded-lg border-0 bg-transparent text-secondary-300 hover:bg-secondary-800 hover:text-secondary-100 cursor-pointer transition-colors'

interface GameRoomProps {
  board: Omit<BoardProps, 'theme'>
  homeLabel: string
  /** A wide panel and a full screen button, for a classroom */
  bigScreen?: boolean
  onHome: () => void
  /** Reaction bubbles over the board */
  feed: React.ReactNode
  /** Dice, players and hints next to the board */
  panel: React.ReactNode
  /** Messages and the result screen */
  children?: React.ReactNode
}

function toggleFullScreen() {
  // Safari on iPhone has no full screen, and a browser may refuse it
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  else document.documentElement.requestFullscreen?.().catch(() => {})
}

/** The screen around a running game, in the player's chosen theme. Online and one-device games share it. */
export default function GameRoom({ board, homeLabel, onHome, bigScreen, feed, panel, children }: GameRoomProps) {
  const [theme, setTheme] = useBoardTheme()
  return (
    <div style={roomStyle(theme)} className="flex h-dvh w-full flex-col overflow-hidden bg-secondary-900 wide:flex-row">
      <div className="relative flex min-h-0 flex-[3] flex-col bg-secondary-950 wide:flex-1 wide:flex-row">
        <div className="flex shrink-0 gap-1 px-2 py-1 wide:flex-col wide:p-2">
          <button type="button" onClick={onHome} title={homeLabel} aria-label={homeLabel} className={TOOL}>
            <Home size={18} strokeWidth={2.5} />
          </button>
          <SoundToggleButton className={TOOL} />
          {bigScreen && (
            <button type="button" onClick={toggleFullScreen} title="Full screen" aria-label="Full screen" className={TOOL}>
              <Maximize size={18} strokeWidth={2.5} />
            </button>
          )}
          <GameSettings theme={theme} onThemeChange={setTheme} className={TOOL} />
        </div>
        {feed}
        {/* The board is the largest square that fits here */}
        <div className="flex min-h-0 min-w-0 flex-1 px-2 pb-2 wide:py-2 wide:pl-0 lg:pr-4">
          <div className="flex h-full w-full items-center justify-center [container-type:size]">
            <div className="w-[min(100cqw,100cqh)]">
              <Board {...board} theme={theme} />
            </div>
          </div>
        </div>
      </div>
      <div className={`flex min-h-0 flex-[2] select-none flex-col gap-4 overflow-y-auto border-t border-secondary-800 bg-secondary-900 p-4 ${bigScreen ? 'wide:w-[34%]' : 'wide:w-80'} wide:flex-none lg:gap-8 wide:border-l wide:border-t-0 lg:p-6`}>
        {panel}
      </div>
      {children}
    </div>
  )
}
