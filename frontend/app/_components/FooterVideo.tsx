'use client'

import React, { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Play, X } from 'lucide-react'

const VIDEO = '/video/snake-ladder-promo.mp4'
const POSTER = '/video/snake-ladder-promo.webp'

/** Rendered only after a press, so the file never loads for people who don't watch it. */
function PromoVideo({ focus = false }: { focus?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)

  // The pressed button is gone, so keyboard users continue from the player
  useEffect(() => {
    if (focus) video.current?.focus({ preventScroll: true })
  }, [focus])

  return (
    <video
      ref={video}
      src={VIDEO}
      poster={POSTER}
      controls
      autoPlay
      playsInline
      aria-label="Snake & Ladder promo video"
      className="block aspect-9/16 w-full rounded-lg bg-secondary-900"
    />
  )
}

/** The promo video in the footer: a player from tablet size up, a button with a window on phones. */
export default function FooterVideo({ className = '' }: { className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [playing, setPlaying] = useState(false)
  const [open, setOpen] = useState(false)

  const openDialog = () => {
    setOpen(true)
    dialog.current?.showModal()
  }

  return (
    <div className={className}>
      <div className="hidden w-full max-w-60 md:block">
        <p className="mb-4 text-base font-bold text-secondary-100">See how it plays</p>
        {playing ? <PromoVideo focus /> : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label="Play the 30 second video"
            className="group relative block aspect-9/16 w-full cursor-pointer overflow-hidden rounded-lg border-0 bg-secondary-900 p-0"
          >
            <Image src={POSTER} alt="" width={540} height={960} unoptimized className="block h-full w-full object-cover" />
            <span className="absolute inset-x-0 bottom-6 mx-auto flex size-16 items-center justify-center rounded-full bg-secondary-950 text-board-400 group-hover:bg-board-500 group-hover:text-secondary-950">
              <Play size={28} fill="currentColor" className="ml-1" />
            </span>
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={openDialog}
        className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-secondary-700 bg-secondary-900 px-5 py-3.5 text-base font-bold text-secondary-100 hover:border-secondary-500 md:hidden"
      >
        <Play size={18} fill="currentColor" className="text-board-400" />
        Watch the video
      </button>
      <dialog
        ref={dialog}
        aria-label="Snake & Ladder promo video"
        onClose={() => setOpen(false)}
        onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close() }}
        className="m-auto max-h-none w-[min(24rem,calc(100vw-2rem),calc((100dvh-6rem)*9/16))] overflow-visible border-0 bg-transparent p-0 text-secondary-100 backdrop:bg-black/80"
      >
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label="Close video"
          className="mb-2 ml-auto block cursor-pointer rounded-lg border-0 bg-secondary-900 p-2.5 text-secondary-100 hover:bg-secondary-800"
        >
          <X size={20} />
        </button>
        {open && <PromoVideo />}
      </dialog>
    </div>
  )
}
