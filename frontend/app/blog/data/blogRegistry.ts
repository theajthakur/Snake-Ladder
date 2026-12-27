import type { ContentSection } from '@/app/_components/ContentSections'
import type { Faq } from '@/app/_components/FaqList'
import { post as history } from './posts/history-of-snakes-and-ladders'
import { post as odds } from './posts/ultimate-strategy-guide'
import { post as fairDice } from './posts/how-dice-math-works'
import { post as teaching } from './posts/teaching-kids-math-with-dice'
import { post as gameNight } from './posts/rise-of-online-board-gaming'

export interface BlogPost {
  slug: string
  /** The heading on the page */
  title: string
  /** The title in search results: about 60 characters */
  metaTitle: string
  /** About 155 characters */
  metaDescription: string
  excerpt: string
  publishDate: string
  updatedDate: string
  category: string
  readingTime: string
  sections: ContentSection[]
  faqs: Faq[]
  /** Slugs of the articles to read next */
  related: string[]
}

/**
 * One article per subject. Before adding one, check that no page here already answers the
 * same question: improve that page instead. When you remove one, add it to redirects.js.
 */
export const allBlogPosts: BlogPost[] = [odds, history, gameNight, teaching, fairDice]

export function getBlogBySlug(slug: string): BlogPost | undefined {
  return allBlogPosts.find((p) => p.slug === slug)
}

export function getRelatedBlogs(post: BlogPost): BlogPost[] {
  return post.related.flatMap((slug) => getBlogBySlug(slug) ?? [])
}
