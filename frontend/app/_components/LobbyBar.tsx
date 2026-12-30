import React from 'react'
import Link from 'next/link'
import { ArrowLeft, Bot, Smartphone, Users } from 'lucide-react'

const SWITCH =
  'inline-flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-secondary-600 bg-transparent px-3 text-sm font-bold text-secondary-100 no-underline transition-colors hover:border-board-500 hover:text-board-400'

export const ComputerSwitch = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className={SWITCH}><Bot size={18} aria-hidden="true" className="max-[419px]:hidden" />vs Computer</button>
)

/** setup=1 opens the setup form even if an unfinished game is saved */
export const DeviceSwitch = () => (
  <Link href="/play/offline?setup=1" rel="nofollow" className={SWITCH}><Smartphone size={18} aria-hidden="true" className="max-[419px]:hidden" />This device</Link>
)

export const OnlineSwitch = () => (
  <Link href="/play/online" className={SWITCH}><Users size={18} aria-hidden="true" className="max-[419px]:hidden" />Play online</Link>
)

/** The way back, and one-tap switches for people who opened the wrong type of game. */
export default function LobbyBar({ children }: { children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <Link href="/" className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-base font-bold text-secondary-200 no-underline hover:text-board-400">
        <ArrowLeft size={20} aria-hidden="true" />Back
      </Link>
      {children && <div role="group" aria-label="Play another way" className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}
