import React from 'react'
import RichText from './RichText'

export interface Faq {
  question: string
  answer: string
}

/** Expandable questions. Answers are always in the page, so search engines can read them. */
export default function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="border-t border-line">
      {faqs.map((faq) => (
        <details key={faq.question} className="group border-b border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-bold hover:text-link [&::-webkit-details-marker]:hidden">
            <span>{faq.question}</span>
            <span aria-hidden="true" className="text-2xl font-normal leading-none text-ink-muted transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="max-w-prose pb-6 text-lg leading-[1.7] text-ink-muted">
            <RichText text={faq.answer} />
          </p>
        </details>
      ))}
    </div>
  )
}
