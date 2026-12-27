/**
 * Permanent redirects for pages that were published once and later merged or removed.
 * Each one points straight at its final page: when you move a page again, update the
 * destinations here so nobody goes through two redirects.
 *
 * Format: final page → the old addresses that now lead to it.
 */
const moved = {
  '/play/offline': ['/play'],

  // ── Pages merged into the main info pages ──
  '/how-to-play': ['/rules'],
  '/faq': ['/help'],
  '/about': ['/features', '/roadmap', '/credits', '/licenses'],
  '/contact': ['/report-bug', '/feedback'],
  '/privacy': ['/cookie-policy', '/safety-privacy', '/blog/safe-and-private-web-gaming'],
  '/terms': ['/disclaimer', '/community-guidelines', '/responsible-gaming'],
  '/compatibility': [
    '/accessibility',
    '/browser-compatibility',
    '/supported-devices',
    '/blog/accessibility-in-browser-games',
    '/blog/mobile-vs-desktop-web-gaming',
    '/blog/making-browser-games-responsive',
  ],
  '/multiplayer-guide': ['/blog/guide-to-hosting-game-rooms'],

  // ── Articles merged into a stronger article on the same subject ──
  '/blog/history-of-snakes-and-ladders': [
    '/blog/evolution-of-dice-games',
    '/blog/revisiting-ludo-and-snakes-ladders',
    '/blog/traditional-vs-modern-board-games',
  ],
  '/blog/ultimate-strategy-guide': [
    '/blog/how-ladders-and-snakes-change-probability',
    '/blog/dice-prediction-strategic-gaming',
    '/blog/psychology-of-board-game-wins',
  ],
  '/blog/how-dice-math-works': [
    '/fair-play',
    '/blog/server-authoritative-netcode',
    '/blog/fastapi-for-real-time-lobbies',
  ],
  '/blog/teaching-kids-math-with-dice': ['/blog/benefits-of-playing-board-games'],
  '/blog/rise-of-online-board-gaming': [
    '/blog/best-coop-browser-games',
    '/blog/best-free-online-games',
    '/blog/best-multiplayer-browser-games',
    '/blog/casual-gaming-trends-2026',
    '/blog/family-game-night-ideas',
    '/blog/simple-games-to-play-on-zoom',
    '/blog/two-player-games-online',
  ],

  // ── Web development articles with no close match ──
  '/blog': [
    '/blog/future-of-webassembly-in-gaming',
    '/blog/how-to-manage-game-state-in-react',
    '/blog/improving-web-game-performance',
    '/blog/sound-design-in-web-games',
  ],
}

module.exports = Object.entries(moved).flatMap(([destination, sources]) =>
  sources.map((source) => ({ source, destination, permanent: true })),
)
