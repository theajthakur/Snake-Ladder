import type { MetadataRoute } from 'next'
import { allBlogPosts } from '@/app/blog/data/blogRegistry'
import { infoPages } from '@/app/info/infoData'
import { SITE_URL } from '@/lib/site'

/** Change this when the home or play pages get new content. Search engines ignore dates that always say "today". */
const GAME_PAGES_UPDATED = '2026-12-28'
/** Pages changed after that date. */
const UPDATED_LATER: Record<string, string> = { '': '2026-12-30', '/saanp-seedhi': '2026-12-30' }

/** The leaderboard really does change every day, when it opens at 5 am in India. */
export const revalidate = 3600

function leaderboardUpdated(): string {
  const HOUR = 60 * 60 * 1000
  // India is 5.5 hours ahead of UTC, so 5 am there is 30 minutes before midnight UTC
  return new Date(Date.now() + 0.5 * HOUR).toISOString().slice(0, 10)
}

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...['', '/play/online', '/play/offline', '/play/daily', '/classroom', '/saanp-seedhi', '/printable-snake-and-ladder-board'].map((path) => ({ url: `${SITE_URL}${path}`, lastModified: UPDATED_LATER[path] ?? GAME_PAGES_UPDATED })),
    { url: `${SITE_URL}/leaderboard`, lastModified: leaderboardUpdated() },
    ...Object.values(infoPages).map((page) => ({ url: `${SITE_URL}/${page.slug}`, lastModified: page.updated })),
    { url: `${SITE_URL}/blog`, lastModified: allBlogPosts.map((p) => p.updatedDate).sort().at(-1) },
    ...allBlogPosts.map((post) => ({ url: `${SITE_URL}/blog/${post.slug}`, lastModified: post.updatedDate })),
  ]
}
