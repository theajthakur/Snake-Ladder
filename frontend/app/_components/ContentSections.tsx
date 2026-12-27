import React from 'react'
import OddsSimulator from './OddsSimulator'
import RichText from './RichText'

export interface ContentTable {
  caption: string
  headers: string[]
  rows: string[][]
}

/** One block of a written page. Text may use [text](/link) and **bold**. */
export interface ContentSection {
  heading?: string
  paragraphs: string[]
  listItems?: string[]
  listType?: 'ordered' | 'unordered'
  table?: ContentTable
  /** An interactive tool shown after the text */
  widget?: 'odds-simulator'
  /** Paragraphs shown after the list or table */
  after?: string[]
}

export function headingId(heading: string): string {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

const TEXT = 'text-sm sm:text-base leading-relaxed text-secondary-400'

export default function ContentSections({ sections }: { sections: ContentSection[] }) {
  return (
    <div className="space-y-8">
      {sections.map((section, idx) => {
        const List = section.listType === 'ordered' ? 'ol' : 'ul'
        return (
          <section key={idx} className="space-y-4">
            {section.heading && (
              <h2
                id={headingId(section.heading)}
                className="text-lg sm:text-xl font-bold font-sans text-secondary-100 scroll-mt-20 border-l-2 border-primary-500 pl-3"
              >
                {section.heading}
              </h2>
            )}
            {section.paragraphs.map((p, i) => (
              <p key={i} className={TEXT}><RichText text={p} /></p>
            ))}
            {section.listItems && (
              <List className={`${section.listType === 'ordered' ? 'list-decimal' : 'list-disc'} list-outside space-y-2 pl-6 ${TEXT}`}>
                {section.listItems.map((item, i) => (
                  <li key={i}><RichText text={item} /></li>
                ))}
              </List>
            )}
            {section.table && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm text-secondary-400">
                  <caption className="caption-bottom pt-2 text-left text-xs text-secondary-500">{section.table.caption}</caption>
                  <thead>
                    <tr>
                      {section.table.headers.map((h) => (
                        <th key={h} scope="col" className="border-b border-secondary-700 py-2 pr-4 font-bold text-secondary-200">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, c) => (
                          <td key={c} className="border-b border-secondary-800 py-2 pr-4">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {section.widget === 'odds-simulator' && <OddsSimulator />}
            {section.after?.map((p, i) => (
              <p key={i} className={TEXT}><RichText text={p} /></p>
            ))}
          </section>
        )
      })}
    </div>
  )
}
