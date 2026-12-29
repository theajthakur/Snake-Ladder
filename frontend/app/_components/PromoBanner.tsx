import React from 'react'
import Image from 'next/image'
import Link from 'next/link'

interface PromoBannerProps {
  href?: string
  className?: string
}

/** Wide 900x300 promotional banner linking to play online. */
export default function PromoBanner({ href = '/play/online', className = '' }: PromoBannerProps) {
  return (
    <Link
      href={href}
      aria-label="Play Snake and Ladder online at snakeladder.me"
      className={`block overflow-hidden rounded-xl border border-line bg-secondary-950 transition-transform duration-200 hover:-translate-y-0.5 hover:border-board-500/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-board-500 ${className}`}
    >
      <Image
        src="/assets/banner-3-more.jpg"
        alt="3 MORE... YOU'RE OUT — Play Snake and Ladder online at snakeladder.me"
        width={900}
        height={300}
        unoptimized
        className="block h-auto w-full object-cover"
      />
    </Link>
  )
}
