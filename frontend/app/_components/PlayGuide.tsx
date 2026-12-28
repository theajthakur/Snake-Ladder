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
      <div className="play-guide border-t border-line bg-page text-ink">
        <div className="mx-auto max-w-2xl space-y-14 px-5 py-20">
          <ContentSections sections={sections} />
          <section>
            <h2 className="mb-6 text-2xl font-bold">Common questions</h2>
            <FaqList faqs={faqs} />
          </section>
        </div>
        <SiteFooter />
      </div>
    </div>
  )
}
