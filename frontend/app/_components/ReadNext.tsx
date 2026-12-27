import React from 'react'
import Link from 'next/link'

/** Links to related pages at the end of something to read. */
export default function ReadNext({ links }: { links: (readonly [href: string, title: string])[] }) {
  if (links.length === 0) return null
  return (
    <nav aria-label="Read next" className="mx-auto mt-20 max-w-2xl border-t border-line pt-10">
      <p className="mb-5 text-xl font-bold">Read next</p>
      <ul className="list-none space-y-4 p-0 text-lg">
        {links.map(([href, title]) => (
          <li key={href}><Link href={href} className="text-link underline underline-offset-4">{title}</Link></li>
        ))}
      </ul>
    </nav>
  )
}
