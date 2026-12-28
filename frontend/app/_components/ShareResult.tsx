'use client'

import React from 'react'
import { MessageCircle } from 'lucide-react'
import { trackEvent } from '@/lib/analytics'
import { countPlay } from '@/lib/playStats'

interface ShareResultProps {
  text: string
  /** Where the friend lands. The site address is added here. */
  path: string
  mode: 'offline' | 'computer' | 'online' | 'daily'
}

/** Sends a finished game to a friend on WhatsApp, with a link they can play straight away. */
export default function ShareResult({ text, path, mode }: ShareResultProps) {
  const share = () => {
    countPlay(mode === 'daily' ? 'shared.daily' : 'shared.result')
    trackEvent('result_shared', { mode })
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${window.location.origin}${path}`)}`, '_blank', 'noopener')
  }
  return (
    <button
      type="button"
      onClick={share}
      className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-0 bg-[#25D366] px-6 text-base font-bold text-secondary-950 transition-colors hover:bg-[#3ee07b]"
    >
      <MessageCircle size={18} className="shrink-0" />
      Challenge a friend
    </button>
  )
}
