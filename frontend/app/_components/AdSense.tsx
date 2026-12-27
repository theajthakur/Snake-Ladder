import React from 'react'

/**
 * Loads Google AdSense. Put it only on pages with real written content: Google does not allow
 * ads on error pages, menus or other screens without it, or beside game controls.
 * The script stays loaded when a visitor moves on to a game without a full page load, so
 * /play must also be on the excluded pages list in the AdSense Auto ads settings.
 */
export default function AdSense() {
  return (
    <script
      async
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5937619927122903"
      crossOrigin="anonymous"
    />
  )
}
