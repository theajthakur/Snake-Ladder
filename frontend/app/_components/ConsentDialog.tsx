'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { setAnalyticsAllowed } from '@/lib/analytics'

interface ConsentPreferences {
  adStorage: boolean
  adUserData: boolean
  adPersonalization: boolean
  analyticsStorage: boolean
}

const STORAGE_KEY = 'snake_ladder_consent_v2'
const OPEN_EVENT = 'open-cookie-settings'

const ACCEPT_ALL: ConsentPreferences = { adStorage: true, adUserData: true, adPersonalization: true, analyticsStorage: true }
const REJECT_ALL: ConsentPreferences = { adStorage: false, adUserData: false, adPersonalization: false, analyticsStorage: false }

function readSaved(): ConsentPreferences | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? { ...REJECT_ALL, ...JSON.parse(saved) } : null
  } catch {
    return null
  }
}

/** Tells the Google tags in app/layout.tsx what they may store. Everything is denied until this runs. */
function applyConsent(prefs: ConsentPreferences) {
  const state = (allowed: boolean) => (allowed ? 'granted' : 'denied')
  window.gtag?.('consent', 'update', {
    ad_storage: state(prefs.adStorage),
    ad_user_data: state(prefs.adUserData),
    ad_personalization: state(prefs.adPersonalization),
    analytics_storage: state(prefs.analyticsStorage),
  })
  setAnalyticsAllowed(prefs.analyticsStorage)
}

/** Footer link that lets visitors change their mind at any time. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className={className}>
      Cookie settings
    </button>
  )
}

const EQUAL =
  'min-h-11 flex-1 cursor-pointer rounded-lg border border-ink bg-white px-5 text-sm font-bold text-ink hover:bg-secondary-50'

function Choice({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-link" />
      <span className="text-sm leading-snug">
        <span className="block font-bold">{label}</span>
        <span className="text-ink-muted">{hint}</span>
      </span>
    </label>
  )
}

export default function ConsentDialog() {
  const [visible, setVisible] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const [prefs, setPrefs] = useState(REJECT_ALL)

  useEffect(() => {
    const saved = readSaved()
    if (saved) applyConsent(saved)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved choice only exists in the browser
    else setVisible(true)

    const open = () => {
      setPrefs(readSaved() ?? REJECT_ALL)
      setChoosing(true)
      setVisible(true)
    }
    window.addEventListener(OPEN_EVENT, open)
    return () => window.removeEventListener(OPEN_EVENT, open)
  }, [])

  const save = (choice: ConsentPreferences) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(choice))
    } catch {
      // Private browsing: the choice still applies to this visit
    }
    applyConsent(choice)
    setVisible(false)
    setChoosing(false)
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label="Cookie choices"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white px-5 py-4 text-ink print:hidden sm:px-10 lg:px-16"
    >
      {choosing && (
        <div className="mb-5 grid gap-4 border-b border-line pb-5 md:grid-cols-3 md:gap-8">
          <Choice
            label="Analytics"
            hint="Shows us which pages and games people use."
            checked={prefs.analyticsStorage}
            onChange={(on) => setPrefs({ ...prefs, analyticsStorage: on })}
          />
          <Choice
            label="Advertising"
            hint="Lets Google store cookies to show and measure ads."
            checked={prefs.adStorage}
            onChange={(on) => setPrefs({ ...prefs, adStorage: on, adUserData: on, adPersonalization: on && prefs.adPersonalization })}
          />
          <Choice
            label="Personalised ads"
            hint="Ads based on your interests. Needs advertising cookies."
            checked={prefs.adPersonalization}
            onChange={(on) => setPrefs({ ...prefs, adPersonalization: on, adStorage: on || prefs.adStorage, adUserData: on || prefs.adUserData })}
          />
        </div>
      )}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <p className="text-sm leading-relaxed">
          May we use cookies to count visits and show ads? The game works either way.{' '}
          <Link href="/privacy" className="text-link underline">Privacy policy</Link>
        </p>
        <div className="flex shrink-0 flex-wrap gap-3">
          <button
            type="button"
            onClick={() => (choosing ? save(prefs) : setChoosing(true))}
            className="min-h-11 w-full cursor-pointer border-0 bg-transparent px-2 text-sm font-bold text-link underline sm:w-auto"
          >
            {choosing ? 'Save my choices' : 'Choose'}
          </button>
          <button type="button" onClick={() => save(REJECT_ALL)} className={`${EQUAL} whitespace-nowrap`}>Reject all</button>
          <button type="button" onClick={() => save(ACCEPT_ALL)} className={`${EQUAL} whitespace-nowrap`}>Accept all</button>
        </div>
      </div>
    </div>
  )
}
