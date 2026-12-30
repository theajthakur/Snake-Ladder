import React from 'react'
import LobbyBar from './LobbyBar'
import SiteHeader from './SiteHeader'

interface LobbyShellProps {
  title: string
  intro?: React.ReactNode
  /** Shows the help text under the page. See .play-guide in globals.css. */
  withGuide?: boolean
  /** Shows a way back to the home page */
  back?: boolean
  /** Buttons next to it, for changing to another type of game */
  switches?: React.ReactNode
  children?: React.ReactNode
}

/** A full screen with one task: set up a game, join one, or wait for friends. */
export default function LobbyShell({ title, intro, withGuide, back, switches, children }: LobbyShellProps) {
  return (
    <div data-lobby={withGuide || undefined} className="flex min-h-svh w-full flex-col bg-secondary-900 text-secondary-100">
      <SiteHeader playLink={false} />
      <div className="mx-auto w-full max-w-md flex-1 px-5 pb-10 pt-4 sm:pb-16 sm:pt-8">
        {back && <LobbyBar>{switches}</LobbyBar>}
        <h1 className="mb-3 text-3xl font-bold leading-tight">{title}</h1>
        {intro && <p className="mb-10 text-base leading-relaxed text-secondary-300">{intro}</p>}
        {children}
      </div>
    </div>
  )
}
