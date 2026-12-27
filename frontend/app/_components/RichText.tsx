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
          const className = 'text-link underline underline-offset-4'
          return link[2].startsWith('/') ? (
            <Link key={i} href={link[2]} className={className}>{link[1]}</Link>
          ) : (
            <a key={i} href={link[2]} className={className} rel="noreferrer">{link[1]}</a>
          )
        }
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i}>{part.slice(2, -2)}</strong>
        }
        return part
      })}
    </>
  )
}
