import React from 'react'
import { Orbitron } from 'next/font/google'
import CursorManager from '@/app/_components/CursorManager'

// Only the game screens use this font, so other pages never download it
const gameFace = Orbitron({ variable: '--font-game-face', subsets: ['latin'] })

export default function PlayLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={gameFace.variable}>
      <CursorManager />
      {children}
    </div>
  )
}
