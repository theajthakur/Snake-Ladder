import React from 'react'
import ContentSections, { type ContentSection } from './ContentSections'
import FaqList, { type Faq } from './FaqList'
import SiteFooter from './SiteFooter'

/** Wraps a play page and adds help text under its setup form. The text is hidden during a game. */
export default function PlayGuide({ sections, faqs, children }: {
  sections: ContentSection[]
  faqs: Faq[]
  children: React.ReactNode
}) {
  return (
    <div className="play-shell">
      {children}
      <div className="play-guide bg-secondary-900">
        <div className="mx-auto max-w-3xl px-4 py-12 space-y-10">
          <ContentSections sections={sections} />
          <section>
            <h2 className="mb-4 text-lg sm:text-xl font-bold font-sans text-secondary-100">Common questions</h2>
            <FaqList faqs={faqs} />
          </section>
        </div>
        <SiteFooter />
      </div>
    </div>
  )
}
