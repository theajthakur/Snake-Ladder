import React from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { allBlogPosts } from '@/app/blog/data/blogRegistry'
import AdSense from '@/app/_components/AdSense'
import JsonLd from '@/app/_components/JsonLd'
import SiteFooter from '@/app/_components/SiteFooter'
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
    <div className="min-h-screen bg-secondary-900 text-secondary-100 font-sans flex flex-col">
      <AdSense />
      <JsonLd data={breadcrumbSchema([{ name: 'Blog', path: '/blog' }])} />

      <header className="sticky top-0 z-40 bg-secondary-900/90 backdrop-blur-md border-b border-secondary-800 py-4 px-4 sm:px-6 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex items-center gap-2 text-secondary-200 hover:text-primary-500 font-orbitron font-black tracking-tight text-lg transition-colors no-underline"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny fixed-size logo */}
          <img src="/icon-48.png" alt="" width={28} height={28} />
          <span>Snake &amp; Ladder</span>
        </Link>
        <Link
          href="/"
          className="flex items-center gap-1.5 px-3 py-2 bg-primary-600 hover:bg-primary-500 text-sm font-bold rounded-lg transition-colors text-white no-underline"
        >
          <ArrowLeft size={14} />
          <span>Play Game</span>
        </Link>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-8 py-10">
        <h1 className="m-0 mb-3 text-3xl font-black tracking-tight">The Snake &amp; Ladder Blog</h1>
        <p className="m-0 mb-10 max-w-2xl text-base leading-relaxed text-secondary-400">
          The numbers, history and ideas behind the game. New to it? Start with{' '}
          <Link href="/how-to-play" className="text-primary-400">how to play</Link>.
        </p>

        <ul className="m-0 p-0 list-none grid gap-5 sm:grid-cols-2">
          {allBlogPosts.map((post, i) => (
            <li key={post.slug} className={i === 0 ? 'sm:col-span-2' : ''}>
              <article className="relative h-full rounded-xl border border-secondary-800 p-6 hover:border-secondary-600 transition-colors">
                <p className="m-0 mb-2 text-xs text-secondary-500">
                  <span className="font-bold text-primary-500">{post.category}</span>
                  {' · '}{post.readingTime}{' · '}
                  <time dateTime={post.updatedDate}>{formatDate(post.updatedDate)}</time>
                </p>
                <h2 className={`m-0 mb-2 font-bold leading-snug ${i === 0 ? 'text-xl sm:text-2xl' : 'text-lg'}`}>
                  {/* The link covers the whole card */}
                  <Link href={`/blog/${post.slug}`} className="text-secondary-100 hover:text-primary-500 no-underline after:absolute after:inset-0">
                    {post.title}
                  </Link>
                </h2>
                <p className="m-0 text-sm leading-relaxed text-secondary-400">{post.excerpt}</p>
              </article>
            </li>
          ))}
        </ul>
      </main>

      <SiteFooter />
    </div>
  )
}
