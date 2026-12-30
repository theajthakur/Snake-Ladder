'use client'

import React, { useId, useRef, useState } from 'react'
import { Heart } from 'lucide-react'
import { submitFeedback, type FeedbackMode } from '@/lib/feedback'
import GamingButton from './GamingButton'

/** Asks for feedback at the bottom of the result card. The form covers the card, on the same background. */
export default function FeedbackSection({ mode }: { mode: FeedbackMode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const hintId = useId()
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<'writing' | 'sending' | 'sent'>('writing')
  const [error, setError] = useState('')

  const close = () => dialog.current?.close()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (status === 'sending') return
    const trimmed = message.trim()
    if (!trimmed) {
      setError('Write a few words before you submit.')
      return
    }
    setStatus('sending')
    setError('')
    try {
      await submitFeedback(trimmed, mode)
      setStatus('sent')
    } catch {
      setStatus('writing')
      setError('We couldn’t save your feedback. Please try again.')
    }
  }

  return (
    <>
      <div className="flex w-full flex-col items-center border-t border-[#2a3347] pt-3 text-sm">
        <p className="leading-relaxed text-secondary-300">
          {status === 'sent'
            ? 'Thank you for your feedback!'
            : 'We’re still learning. If you have a moment, we’d be grateful for your feedback.'}
        </p>
        {status !== 'sent' && (
          <button
            type="button"
            onClick={() => dialog.current?.showModal()}
            className="min-h-11 cursor-pointer border-0 bg-transparent px-3 font-bold text-board-500 underline underline-offset-2 hover:text-board-400"
          >
            Share feedback
          </button>
        )}
      </div>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="result-dialog m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-[440px] overflow-y-auto rounded-3xl border border-[#2a3347] bg-[#171d2b] p-0 text-left text-white"
      >
        <div className="p-4 sm:p-6">
          {status === 'sent' ? (
            <div className="flex flex-col items-center gap-3 py-2 text-center">
              <Heart size={48} className="shrink-0 text-board-500" />
              <div role="status">
                <h3 id={titleId} className="font-game text-2xl font-bold sm:text-3xl">Thank you!</h3>
                <p className="mt-3 text-base text-secondary-300">We got your feedback. It helps us make the game better.</p>
              </div>
              <GamingButton autoFocus onClick={close} className="mt-3 min-h-13! w-full">Back to result</GamingButton>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <h3 id={titleId} className="text-xl font-bold">Your feedback</h3>
              <p id={hintId} className="mt-2 text-sm text-secondary-300">What did you like, and what can we do better?</p>
              <textarea
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value)
                  setError('')
                }}
                maxLength={2000}
                rows={4}
                readOnly={status === 'sending'}
                aria-labelledby={titleId}
                aria-describedby={hintId}
                placeholder="Write here…"
                className="mt-3 block w-full resize-none select-text rounded-xl border border-secondary-600 bg-[#0b0e18] p-3 text-base text-white placeholder:text-secondary-500"
              />
              {error && <p role="alert" className="mt-2 text-sm text-primary-400">{error}</p>}
              <GamingButton type="submit" disabled={status === 'sending'} className="mt-3 min-h-13! w-full">
                {status === 'sending' ? 'Submitting…' : 'Submit'}
              </GamingButton>
              <button
                type="button"
                onClick={close}
                className="mt-3 min-h-11 w-full cursor-pointer rounded-xl border-0 bg-transparent text-sm font-bold text-secondary-300 hover:text-white"
              >
                Back to result
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  )
}
