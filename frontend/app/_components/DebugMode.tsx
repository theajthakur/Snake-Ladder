import React, { lazy, Suspense } from 'react'

export type DebugScreen = 'offline' | 'online' | 'daily'

// next.config.js fills in MODE when it builds, so other builds don't contain the debug code at all
const DebugScreens = process.env.MODE === 'DEV' ? lazy(() => import('./DebugScreens')) : null

/** With MODE=DEV, adds a panel that opens the finish screen from the address: ?is_completed=true */
export default function DebugMode({ screen, children }: { screen: DebugScreen; children: React.ReactNode }) {
  if (!DebugScreens) return children
  return (
    <Suspense>
      <DebugScreens screen={screen}>{children}</DebugScreens>
    </Suspense>
  )
}
