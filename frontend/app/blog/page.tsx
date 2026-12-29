import React from 'react'
import Link from 'next/link'
import { allBlogPosts } from '@/app/blog/data/blogRegistry'
import AdSense from '@/app/_components/AdSense'
import JsonLd from '@/app/_components/JsonLd'
import PromoBanner from '@/app/_components/PromoBanner'
import ReadingPage from '@/app/_components/ReadingPage'
import { formatDate } from '@/lib/formatDate'
import { breadcrumbSchema, pageMetadata } from '@/lib/site'

export const metadata = pageMetadata({
  path: '/blog',
  title: 'Snake and Ladder Blog: Odds, History & Ways to Play',
  description:
    'Learn more about Snake and Ladder: the real odds of every snake, where the game came from, how to teach maths with it, and how to host a game night online.',
})

export default function BlogPage() {
  return (
    <ReadingPage>
      <AdSense />
      <JsonLd data={breadcrumbSchema([{ name: 'Blog', path: '/blog' }])} />
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-5 text-4xl font-bold leading-tight sm:text-5xl">The Snake &amp; Ladder Blog</h1>
        <p className="mb-16 text-xl leading-relaxed text-ink-muted">
          The numbers, history and ideas behind the game. New to it? Start with{' '}
          <Link href="/how-to-play" className="text-link underline underline-offset-4">how to play</Link>.
        </p>
        <ul className="list-none divide-y divide-line border-t border-line p-0">
          {allBlogPosts.map((post) => (
            <li key={post.slug} className="py-10">
              <article>
                <h2 className="mb-3 text-2xl font-bold leading-snug">
                  <Link href={`/blog/${post.slug}`} className="text-ink no-underline hover:text-link hover:underline">{post.title}</Link>
                </h2>
                <p className="mb-3 text-lg leading-relaxed text-ink-muted">{post.excerpt}</p>
                <p className="text-base text-ink-muted">
                  {post.readingTime}, updated <time dateTime={post.updatedDate}>{formatDate(post.updatedDate)}</time>
                </p>
              </article>
            </li>
          ))}
        </ul>
        <div className="mt-16">
          <PromoBanner />
        </div>
      </div>
    </ReadingPage>
  )
}
