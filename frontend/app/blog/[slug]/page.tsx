import React from 'react'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { allBlogPosts, getBlogBySlug, getRelatedBlogs } from '@/app/blog/data/blogRegistry'
import AdSense from '@/app/_components/AdSense'
import ContentSections from '@/app/_components/ContentSections'
import FaqList from '@/app/_components/FaqList'
import JsonLd from '@/app/_components/JsonLd'
import ReadNext from '@/app/_components/ReadNext'
import ReadingPage from '@/app/_components/ReadingPage'
import { formatDate } from '@/lib/formatDate'
import { ORGANIZATION_ID, OG_IMAGE, SITE_NAME, SITE_URL, breadcrumbSchema, faqSchema, pageMetadata } from '@/lib/site'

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
    <ReadingPage>
      <AdSense />
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema([{ name: 'Blog', path: '/blog' }, { name: post.title, path: `/blog/${post.slug}` }])} />
      <JsonLd data={faqSchema(post.faqs)} />

      <article className="mx-auto max-w-2xl">
        <header className="mb-14">
          <Link href="/blog" className="text-base text-link underline underline-offset-4">All articles</Link>
          <h1 className="mb-5 mt-6 text-4xl font-bold leading-tight sm:text-5xl">{post.title}</h1>
          <p className="text-base text-ink-muted">
            {post.readingTime}, updated <time dateTime={post.updatedDate}>{formatDate(post.updatedDate)}</time>
          </p>
        </header>

        <ContentSections sections={post.sections} />

        <section className="mt-20">
          <h2 className="mb-6 text-2xl font-bold">Common questions</h2>
          <FaqList faqs={post.faqs} />
        </section>

        <p className="mb-0 mt-14 text-base leading-relaxed text-ink-muted">
          Written by the team behind <Link href="/about" className="text-link underline underline-offset-4">Snake &amp; Ladder Online</Link>.
          First published {formatDate(post.publishDate)}. Spotted a mistake?{' '}
          <Link href="/contact" className="text-link underline underline-offset-4">Tell us</Link>.
        </p>
      </article>

      <ReadNext links={[
        ...related.map((rel) => [`/blog/${rel.slug}`, rel.title] as const),
        ['/how-to-play', 'How to play: the full rules'],
      ]} />
    </ReadingPage>
  )
}
