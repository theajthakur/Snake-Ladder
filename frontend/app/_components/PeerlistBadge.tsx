import React from 'react'

/** Peerlist upvote badge for page footers. */
export default function PeerlistBadge() {
  return (
    <div className="flex justify-center py-2">
      <a
        href="https://peerlist.io/theajthakur/project/snake--ladder--online-multiplayer-game"
        target="_blank"
        rel="noreferrer"
        className="inline-flex"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- live SVG with the current vote count */}
        <img
          src="https://peerlist.io/api/v1/projects/embed/PRJHBARQADJDB8BK73O7ERP8D7KMQR?showUpvote=true&theme=light"
          alt="Snake & Ladder on Peerlist"
          loading="lazy"
          style={{ width: 'auto', height: '44px' }}
          className="rounded-xl max-w-full"
        />
      </a>
    </div>
  )
}
