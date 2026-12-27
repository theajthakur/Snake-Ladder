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

const TEXT = 'text-lg leading-[1.7]'

export default function ContentSections({ sections }: { sections: ContentSection[] }) {
  return (
    <div className="space-y-14">
      {sections.map((section, idx) => {
        const List = section.listType === 'ordered' ? 'ol' : 'ul'
        return (
          <section key={idx} className="space-y-5">
            {section.heading && (
              <h2
                id={headingId(section.heading)}
                className="scroll-mt-8 text-2xl font-bold leading-snug"
              >
                {section.heading}
              </h2>
            )}
            {section.paragraphs.map((p, i) => (
              <p key={i} className={TEXT}><RichText text={p} /></p>
            ))}
            {section.listItems && (
              <List className={`${section.listType === 'ordered' ? 'list-decimal' : 'list-disc'} list-outside space-y-3 pl-6 ${TEXT}`}>
                {section.listItems.map((item, i) => (
                  <li key={i}><RichText text={item} /></li>
                ))}
              </List>
            )}
            {section.table && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-base">
                  <caption className="caption-bottom pt-3 text-left text-base text-ink-muted">{section.table.caption}</caption>
                  <thead>
                    <tr>
                      {section.table.headers.map((h) => (
                        <th key={h} scope="col" className="border-b-2 border-ink py-3 pr-4 font-bold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, c) => (
                          <td key={c} className="border-b border-line py-3 pr-4">{cell}</td>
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
