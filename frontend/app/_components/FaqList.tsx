import React from 'react'
import RichText from './RichText'

export interface Faq {
  question: string
  answer: string
}

/** Expandable questions. Answers are always in the page, so search engines can read them. */
export default function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="space-y-3">
      {faqs.map((faq) => (
        <details key={faq.question} className="group bg-secondary-900/60 border border-secondary-800 rounded-xl">
          <summary className="flex items-center justify-between gap-3 px-5 py-4 text-sm font-bold text-secondary-200 hover:text-secondary-100 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span>{faq.question}</span>
            <span aria-hidden="true" className="text-primary-500 font-mono text-base group-open:rotate-45 transition-transform">+</span>
          </summary>
          <p className="m-0 px-5 pb-4 text-sm leading-relaxed text-secondary-400">
            <RichText text={faq.answer} />
          </p>
        </details>
      ))}
    </div>
  )
}
