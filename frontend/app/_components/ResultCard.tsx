import React from 'react'

/** The full screen shown when a game ends. Scrolls when the card is taller than the screen. */
export default function ResultCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[1000] select-none overflow-y-auto overscroll-contain result-backdrop">
      <div className="flex min-h-full items-center justify-center p-3 sm:p-6">
        <div className="flex w-full min-w-0 max-w-[440px] flex-col items-center gap-3 rounded-3xl border border-[#2a3347] bg-[#171d2b] px-4 py-6 text-center sm:px-7 sm:py-8">
          {children}
        </div>
      </div>
    </div>
  )
}

export function ResultTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="max-w-full font-game text-2xl font-bold text-white [overflow-wrap:anywhere] sm:text-3xl">{children}</h2>
}
