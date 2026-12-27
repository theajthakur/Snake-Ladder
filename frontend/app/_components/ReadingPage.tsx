import React from 'react'
import SiteFooter from './SiteFooter'
import SiteHeader from './SiteHeader'

/** Dark text on white, for everything people come to read. */
export default function ReadingPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="reading-page flex min-h-svh flex-col bg-white text-ink print:block print:min-h-0">
      <SiteHeader />
      <main className="w-full flex-1 px-5 py-12 sm:px-10 sm:py-20 lg:px-16 print:p-0">{children}</main>
      <SiteFooter />
    </div>
  )
}
