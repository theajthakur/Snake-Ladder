import type { MetadataRoute } from 'next'
import { allBlogPosts } from '@/app/blog/data/blogRegistry'
import { infoPages } from '@/app/info/infoData'
import { SITE_URL } from '@/lib/site'

/** Change this when the home or play pages get new content. Search engines ignore dates that always say "today". */
const GAME_PAGES_UPDATED = '2026-12-28'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...['', '/play/online', '/play/offline', '/printable-snake-and-ladder-board'].map((path) => ({ url: `${SITE_URL}${path}`, lastModified: GAME_PAGES_UPDATED })),
    ...Object.values(infoPages).map((page) => ({ url: `${SITE_URL}/${page.slug}`, lastModified: page.updated })),
    { url: `${SITE_URL}/blog`, lastModified: allBlogPosts.map((p) => p.updatedDate).sort().at(-1) },
    ...allBlogPosts.map((post) => ({ url: `${SITE_URL}/blog/${post.slug}`, lastModified: post.updatedDate })),
  ]
}
