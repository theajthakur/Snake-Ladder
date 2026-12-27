'use client'

import React, { useRef } from 'react'
import { Settings, X } from 'lucide-react'
import Ladder from '@/app/_components/board/Ladder'
import Snake from '@/app/_components/board/Snake'
import { BOARD_THEMES, type BoardTheme } from '@/lib/boardThemes'

/** The bottom left corner of a board, small. */
function ThemePreview({ theme }: { theme: BoardTheme }) {
  return (
    <svg viewBox="-12 688 424 324" aria-hidden="true" className="block h-auto w-full rounded-md" style={{ backgroundColor: theme.frame }}>
      {Array.from({ length: 12 }, (_, i) => {
        const col = i % 4
        const row = 7 + Math.floor(i / 4)
        return <rect key={i} x={col * 100} y={row * 100} width={100} height={100} fill={(col + row) % 2 ? theme.light : theme.dark} />
      })}
      <Ladder from={2} to={21} color={theme.ladder} outline={theme.outline} />
      <Snake head={24} tail={3} color={theme.snakes[0]} outline={theme.outline} />
    </svg>
  )
}

interface GameSettingsProps {
  theme: BoardTheme
  onThemeChange: (key: string) => void
  className?: string
}

/** The settings button in a game, with its window. The choice applies and saves at once. */
export default function GameSettings({ theme, onThemeChange, className }: GameSettingsProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} aria-label="Settings" title="Settings" className={className}>
        <Settings size={18} strokeWidth={2.5} />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="settings-title"
        onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close() }}
        className="m-auto max-h-[90dvh] w-[min(30rem,calc(100vw-2rem))] rounded-xl border border-secondary-700 bg-secondary-900 p-0 text-secondary-100 backdrop:bg-black/60"
      >
        <div className="p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 id="settings-title" className="text-xl font-bold">Settings</h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close settings" className="-mr-2 cursor-pointer rounded-lg border-0 bg-transparent p-2.5 text-secondary-300 hover:text-secondary-100">
              <X size={20} />
            </button>
          </div>
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-3 p-0 text-base font-bold">Board theme</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {BOARD_THEMES.map((option) => (
                <label
                  key={option.key}
                  className="cursor-pointer rounded-lg border-2 border-secondary-700 p-2 hover:border-secondary-500 has-checked:border-board-500 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-board-500"
                >
                  <input
                    type="radio"
                    name="board-theme"
                    value={option.key}
                    checked={option.key === theme.key}
                    onChange={() => onThemeChange(option.key)}
                    className="sr-only"
                  />
                  <ThemePreview theme={option} />
                  <span className="mt-2 block text-center text-sm font-bold">{option.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </dialog>
    </>
  )
}
