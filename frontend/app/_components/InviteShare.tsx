'use client'

import React, { useEffect, useState } from 'react'
import { Check, Link2, MessageCircle } from 'lucide-react'
import { trackEvent } from '@/lib/analytics'
import { countPlay } from '@/lib/playStats'

/** One-tap ways to bring a friend into a waiting room. */
export default function InviteShare({ gameId }: { gameId: string }) {
  const [copied, setCopied] = useState(false)
  // Shown for copying by hand when the browser blocks clipboard access
  const [manualLink, setManualLink] = useState<string | null>(null)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  const inviteLink = () => `${window.location.origin}/play/online?game_id=${encodeURIComponent(gameId)}`

  const shareWhatsApp = () => {
    const text = `Play Snake & Ladder with me! Tap to join: ${inviteLink()}`
    countPlay('shared.invite')
    trackEvent('invite_shared', { method: 'whatsapp' })
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  const copyLink = async () => {
    countPlay('shared.invite')
    trackEvent('invite_shared', { method: 'copy_link' })
    try {
      await navigator.clipboard.writeText(inviteLink())
      setCopied(true)
    } catch {
      setManualLink(inviteLink())
    }
  }

  const button = 'flex-1 min-h-12 px-3 flex items-center justify-center gap-2 rounded-lg border-0 text-base font-bold cursor-pointer transition-colors'

  return (
    <div>
      <div className="flex gap-3">
        <button type="button" onClick={shareWhatsApp} className={`${button} bg-[#25D366] hover:bg-[#3ee07b] text-secondary-950`}>
          <MessageCircle size={17} className="shrink-0" />
          WhatsApp
        </button>
        <button type="button" onClick={copyLink} className={`${button} bg-secondary-700 hover:bg-secondary-600 text-white`}>
          {copied ? <Check size={17} className="shrink-0" /> : <Link2 size={17} className="shrink-0" />}
          <span aria-live="polite">{copied ? 'Copied' : 'Copy link'}</span>
        </button>
      </div>
      {manualLink && (
        <input
          readOnly
          aria-label="Invite link"
          value={manualLink}
          onFocus={(e) => e.target.select()}
          className="mt-2.5 w-full bg-secondary-900 border border-secondary-700 rounded-lg px-4 py-3 text-base text-white outline-none"
        />
      )}
    </div>
  )
}
