import React from 'react'
import Link from 'next/link'

/** Renders content strings, turning [text](/link) into links and **text** into bold. */
export default function RichText({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g)
  return (
    <>
      {parts.map((part, i) => {
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
        if (link) {
          const className = 'text-primary-400 underline underline-offset-2 hover:text-primary-300'
          return link[2].startsWith('/') ? (
            <Link key={i} href={link[2]} className={className}>{link[1]}</Link>
          ) : (
            <a key={i} href={link[2]} className={className} rel="noreferrer">{link[1]}</a>
          )
        }
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} className="text-secondary-200">{part.slice(2, -2)}</strong>
        }
        return part
      })}
    </>
  )
}
