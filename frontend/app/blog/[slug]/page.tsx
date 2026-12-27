import React from 'react'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { allBlogPosts, getBlogBySlug, getRelatedBlogs } from '@/app/blog/data/blogRegistry'
import AdSense from '@/app/_components/AdSense'
import ContentSections, { headingId } from '@/app/_components/ContentSections'
import FaqList from '@/app/_components/FaqList'
import JsonLd from '@/app/_components/JsonLd'
import SiteFooter from '@/app/_components/SiteFooter'
import { formatDate } from '@/lib/formatDate'
import { ORGANIZATION_ID, OG_IMAGE, SITE_NAME, SITE_URL, breadcrumbSchema, faqSchema, pageMetadata } from '@/lib/site'
import { ArrowLeft, BookOpen, CalendarDays, ChevronRight, Clock, Dice5 } from 'lucide-react'

// Static params to pre-render all registered blog posts during build time
export async function generateStaticParams() {
  return allBlogPosts.map((post) => ({
    slug: post.slug,
  }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const post = getBlogBySlug((await params).slug)
  if (!post) return {}
  return pageMetadata({
    path: `/blog/${post.slug}`,
    title: post.metaTitle,
    description: post.metaDescription,
    published: post.publishDate,
    modified: post.updatedDate,
  })
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = getBlogBySlug((await params).slug)
  if (!post) notFound()

  const related = getRelatedBlogs(post)
  const headings = post.sections.flatMap((s) => s.heading ?? [])
  const url = `${SITE_URL}/blog/${post.slug}`

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription,
    image: `${SITE_URL}${OG_IMAGE.url}`,
    datePublished: post.publishDate,
    dateModified: post.updatedDate,
    author: { '@type': 'Organization', '@id': ORGANIZATION_ID, name: SITE_NAME, url: `${SITE_URL}/about` },
    publisher: {
      '@type': 'Organization',
      '@id': ORGANIZATION_ID,
      name: SITE_NAME,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png` },
    },
    mainEntityOfPage: url,
  }

  return (
    <div className="min-h-screen bg-secondary-900 text-secondary-100 font-sans flex flex-col">
      <AdSense />
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema([{ name: 'Blog', path: '/blog' }, { name: post.title, path: `/blog/${post.slug}` }])} />
      <JsonLd data={faqSchema(post.faqs)} />

      {/* ── Top Header Navigation ── */}
      <header className="sticky top-0 z-50 bg-secondary-900/90 backdrop-blur-md border-b border-secondary-800 py-4 px-4 sm:px-6 flex items-center justify-between">
        <Link
          href="/blog"
          className="flex items-center gap-2 text-secondary-200 hover:text-primary-500 font-orbitron font-black tracking-tight text-lg transition-colors no-underline"
        >
          <img src="/icon-48.png" alt="" width={28} height={28} />
          <span className="whitespace-nowrap">Snake &amp; Ladder</span>
        </Link>
        <div className="flex gap-3">
          <Link
            href="/blog"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-secondary-800 hover:bg-secondary-750 border border-secondary-700 hover:border-secondary-600 text-xs font-bold rounded-lg transition-colors text-secondary-200 no-underline"
          >
            <BookOpen size={14} />
            <span>Articles</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 hover:bg-primary-500 text-xs font-black rounded-lg transition-colors text-white no-underline shadow-sm"
          >
            <ArrowLeft size={14} />
            <span className="whitespace-nowrap">Play Game</span>
          </Link>
        </div>
      </header>

      {/* ── Breadcrumb Bar ── */}
      <div className="bg-secondary-950 border-b border-secondary-800/60 py-3 px-4">
        <nav className="max-w-7xl w-full mx-auto flex items-center gap-1.5 text-[0.68rem] font-bold text-secondary-500 font-sans uppercase">
          <Link href="/" className="hover:text-primary-500 no-underline text-secondary-500">Home</Link>
          <ChevronRight size={10} className="text-secondary-700" />
          <Link href="/blog" className="hover:text-primary-500 no-underline text-secondary-500">Blog</Link>
          <ChevronRight size={10} className="text-secondary-700" />
          <span className="text-secondary-400 select-none max-w-xs truncate">{post.title}</span>
        </nav>
      </div>

      {/* ── Main Layout Wrapper ── */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col lg:flex-row gap-8">
        
        {/* ── Left Content Body (Article) ── */}
        <main className="flex-1 min-w-0">
          <article className="bg-secondary-850 border border-secondary-800 rounded-2xl p-6 md:p-10 shadow-sm font-inter text-secondary-300">
            {/* Meta Header */}
            <header className="mb-8 pb-6 border-b border-secondary-800/60">
              <span className="text-[0.62rem] font-bold text-primary-500 uppercase tracking-wider bg-primary-950/30 px-2.5 py-1 rounded border border-primary-900/30 font-sans">
                {post.category}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black font-sans text-secondary-100 tracking-tight mt-4 mb-4 leading-tight">
                {post.title}
              </h1>
              <div className="flex gap-4 flex-wrap items-center text-xs text-secondary-400 font-sans font-medium">
                <span className="flex items-center gap-1">
                  <CalendarDays size={13} className="text-primary-500" />
                  Updated <time dateTime={post.updatedDate}>{formatDate(post.updatedDate)}</time>
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={13} className="text-primary-500" />
                  {post.readingTime}
                </span>
              </div>
            </header>

            <ContentSections sections={post.sections} />

            <section className="mt-12 pt-8 border-t border-secondary-800/60">
              <h2 className="text-lg sm:text-xl font-bold font-sans text-secondary-100 mb-6">Common questions</h2>
              <FaqList faqs={post.faqs} />
            </section>

            <p className="mt-10 mb-0 pt-6 border-t border-secondary-800/60 text-xs leading-relaxed text-secondary-500">
              Written by the team behind <Link href="/about" className="text-secondary-300">Snake &amp; Ladder Online</Link>.
              First published {formatDate(post.publishDate)}. Spotted a mistake? <Link href="/contact" className="text-secondary-300">Tell us</Link>.
            </p>
          </article>

        </main>

        {/* ── Right Sticky Sidebar ── */}
        <aside className="w-full lg:w-80 shrink-0 flex flex-col gap-6">
          
          <nav aria-label="On this page" className="bg-secondary-850 border border-secondary-800 rounded-xl p-5 hidden lg:block">
            <p className="m-0 mb-3 pb-1.5 border-b border-secondary-800/40 text-sm font-bold text-secondary-200">On this page</p>
            <ul className="space-y-2.5 p-0 m-0 list-none text-sm">
              {headings.map((heading) => (
                <li key={heading}>
                  <a href={`#${headingId(heading)}`} className="text-secondary-400 hover:text-primary-500 transition-colors no-underline">
                    {heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="bg-secondary-850 border border-secondary-800 rounded-xl p-5 text-center">
            <Dice5 size={32} className="text-primary-500 mx-auto mb-3" />
            <p className="m-0 mb-2 text-base font-bold text-secondary-100">Fancy a game?</p>
            <p className="m-0 mb-4 text-sm text-secondary-400 leading-relaxed">
              Play a bot, a friend online, or someone next to you. No sign-up.
            </p>
            <Link
              href="/"
              className="block w-full py-2.5 bg-primary-600 hover:bg-primary-500 text-white text-sm font-bold rounded-lg transition-colors no-underline"
            >
              Play Snake &amp; Ladder
            </Link>
          </div>

          <div className="bg-secondary-850 border border-secondary-800 rounded-xl p-5">
            <p className="m-0 mb-3 pb-1.5 border-b border-secondary-800/40 text-sm font-bold text-secondary-200">Read next</p>
            <ul className="space-y-3.5 p-0 m-0 list-none text-sm">
              {related.map((rel) => (
                <li key={rel.slug}>
                  <Link href={`/blog/${rel.slug}`} className="font-bold text-secondary-200 hover:text-primary-500 transition-colors no-underline leading-snug">
                    {rel.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/how-to-play" className="font-bold text-secondary-200 hover:text-primary-500 transition-colors no-underline leading-snug">
                  How to Play: the Full Rules
                </Link>
              </li>
            </ul>
          </div>
        </aside>

      </div>

      <SiteFooter />
    </div>
  )
}
