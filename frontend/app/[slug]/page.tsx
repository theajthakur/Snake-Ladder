import React from 'react'
import { notFound } from 'next/navigation'
import { infoPages } from '@/app/info/infoData'
import AdSense from '@/app/_components/AdSense'
import ContentSections from '@/app/_components/ContentSections'
import FaqList from '@/app/_components/FaqList'
import JsonLd from '@/app/_components/JsonLd'
import ReadNext from '@/app/_components/ReadNext'
import ReadingPage from '@/app/_components/ReadingPage'
import { breadcrumbSchema, faqSchema, pageMetadata } from '@/lib/site'

// Define static slugs to pre-render at build time
export async function generateStaticParams() {
  return Object.keys(infoPages).map((slug) => ({
    slug,
  }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const page = infoPages[(await params).slug]
  if (!page) return {}
  return pageMetadata({ path: `/${page.slug}`, title: page.metaTitle, description: page.description })
}

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const activePage = infoPages[slug]

  if (!activePage) {
    notFound()
  }

  // Get other pages in the same category for contextual cross-linking
  const relatedPages = Object.values(infoPages).filter(
    (p) => p.category === activePage.category && p.slug !== activePage.slug
  )

  return (
    <ReadingPage>
      {activePage.category === 'guides' && <AdSense />}
      <JsonLd data={breadcrumbSchema([{ name: activePage.title, path: `/${activePage.slug}` }])} />
      {activePage.faqs && <JsonLd data={faqSchema(activePage.faqs)} />}

      <article className="mx-auto max-w-2xl">
        <header className="mb-14">
          <h1 className="mb-5 text-4xl font-bold leading-tight sm:text-5xl">{activePage.title}</h1>
          <p className="text-xl leading-relaxed text-ink-muted">{activePage.description}</p>
        </header>

        <div className="space-y-14">
          <ContentSections sections={activePage.sections} />
          {activePage.faqs && (
            <section>
              {activePage.sections.length > 1 && <h2 className="mb-6 text-2xl font-bold">Common questions</h2>}
              <FaqList faqs={activePage.faqs} />
            </section>
          )}
        </div>
      </article>

      <ReadNext links={relatedPages.slice(0, 3).map((page) => [`/${page.slug}`, page.title] as const)} />
    </ReadingPage>
  )
}
