'use client'

import React, { useState } from 'react'
import { X } from 'lucide-react'

export default function PeerlistFloatingBadge() {
  const [visible, setVisible] = useState(true)

  if (!visible) return null

  const handleClose = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation()
    setVisible(false)
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 md:bottom-6 md:right-6 md:left-auto z-[9999] p-3 md:p-2.5 bg-secondary-900/95 md:bg-secondary-850/95 border-t md:border border-secondary-750 md:rounded-2xl shadow-2xl backdrop-blur-md flex items-center justify-between md:justify-start gap-3 transition-all duration-300 pointer-events-auto">
      <a
        href="https://peerlist.io/theajthakur/project/snake--ladder--online-multiplayer-game"
        target="_blank"
        rel="noreferrer"
        className="flex-1 md:flex-initial flex items-center justify-center hover:scale-[1.02] transition-transform"
      >
        <img
          src="https://peerlist.io/api/v1/projects/embed/PRJHBARQADJDB8BK73O7ERP8D7KMQR?showUpvote=true&theme=light"
          alt="Snake & Ladder - Online Multiplayer Game"
          style={{ width: 'auto', height: '44px' }}
          className="rounded-xl shadow-md max-w-full"
        />
      </a>
      <button
        type="button"
        onClick={handleClose}
        onTouchEnd={handleClose}
        aria-label="Close Peerlist badge"
        className="w-10 h-10 p-2 text-secondary-300 hover:text-white active:scale-95 bg-secondary-800/90 hover:bg-secondary-700 active:bg-secondary-600 rounded-full cursor-pointer transition-all border-0 shrink-0 flex items-center justify-center shadow-md touch-manipulation"
      >
        <X size={18} strokeWidth={2.5} />
      </button>
    </div>
  )
}
