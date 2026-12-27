import type { Metadata } from 'next'
import React from 'react'
import Link from 'next/link'
import { buttonClass } from '@/app/_components/GamingButton'
import SiteFooter from '@/app/_components/SiteFooter'
import SiteHeader from '@/app/_components/SiteHeader'

export const metadata: Metadata = {
  title: { absolute: 'Page Not Found | Snake & Ladder Online' },
  description: 'This page does not exist.',
}

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col bg-secondary-900 text-secondary-100">
      <SiteHeader />
      <main className="flex w-full flex-1 flex-col items-start justify-center px-5 py-20 sm:px-10 lg:px-16">
        <h1 className="mb-5 text-4xl font-bold leading-tight sm:text-5xl">You slid off the board</h1>
        <p className="mb-10 max-w-md text-lg leading-relaxed text-secondary-300">
          This page doesn&apos;t exist or has moved. Start a game, or pick a page below.
        </p>
        <Link href="/" className={buttonClass('primary', 'xl')}>Play Snake &amp; Ladder</Link>
      </main>
      <SiteFooter />
    </div>
  )
}
