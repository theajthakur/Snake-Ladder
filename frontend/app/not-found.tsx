import type { Metadata } from 'next'
import React from 'react'
import Link from 'next/link'
import SiteFooter from '@/app/_components/SiteFooter'

export const metadata: Metadata = {
  title: { absolute: 'Page Not Found | Snake & Ladder Online' },
  description: 'This page does not exist.',
}

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-secondary-900 font-sans text-secondary-100">
      <main className="flex flex-1 flex-col items-center justify-center gap-5 px-4 py-16 text-center">
        <h1 className="m-0 text-2xl font-black">You slid off the board</h1>
        <p className="m-0 max-w-sm text-sm leading-relaxed text-secondary-400">
          This page doesn&apos;t exist or has moved. Start a game, or pick a page below.
        </p>
        <Link href="/" className="rounded-xl bg-primary-600 px-6 py-3 text-sm font-bold text-white no-underline hover:bg-primary-500">
          Play Snake &amp; Ladder
        </Link>
      </main>
      <SiteFooter />
    </div>
  )
}
