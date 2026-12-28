import type { Metadata } from 'next'

export const SITE_URL = (process.env.NEXT_PUBLIC_FRONTEND_URL || 'https://www.snakeladder.me').replace(/\/$/, '')
export const SITE_NAME = 'Snake & Ladder Online'

export const HOME_TITLE = '🐍 Play Snake & Ladder Online - Multiplayer Board Game 🎲'
export const HOME_DESCRIPTION =
  'Play Snake and Ladder online for free. Start instantly against a bot, invite friends to a private multiplayer room, or share one screen. No download, no sign-up.'

export const OG_IMAGE = {
  url: '/share-card.jpg',
  width: 1200,
  height: 630,
  alt: 'Snake and Ladder online multiplayer board game',
}

interface PageInfo {
  path: string
  title: string
  description: string
  /** Dates make it an article */
  published?: string
  modified?: string
  locale?: string
}

/** Title, description, canonical and social tags for one page. */
export function pageMetadata({ path, title, description, published, modified, locale = 'en_US' }: PageInfo): Metadata {
  const article = published ? { type: 'article' as const, publishedTime: published, modifiedTime: modified } : { type: 'website' as const }
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { ...article, locale, siteName: SITE_NAME, url: path, title, description, images: [OG_IMAGE] },
    twitter: { card: 'summary_large_image', title, description, images: [OG_IMAGE.url] },
  }
}

export const ORGANIZATION_ID = `${SITE_URL}/#organization`

/** The person who makes and publishes the site, for structured data. */
export const CREATOR = {
  '@type': 'Person',
  '@id': `${SITE_URL}/about#vijay-singh`,
  name: 'Vijay Singh',
  url: `${SITE_URL}/about`,
  sameAs: [
    'https://github.com/theajthakur',
    'https://www.linkedin.com/in/theajthakur',
    'https://dev.vijstack.com',
  ],
}
export const WEBSITE_ID = `${SITE_URL}/#website`

/** Breadcrumb trail for structured data. Home is added for you. */
export function breadcrumbSchema(trail: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '' }, ...trail].map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  }
}

export function faqSchema(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: plainText(faq.answer) },
    })),
  }
}

/** Drops the [text](/link) and **bold** marks used in page content. */
export function plainText(text: string): string {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1')
}
