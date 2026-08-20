import React from 'react'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { infoPages } from '@/app/info/infoData'
import SupportHub from '@/app/info/SupportHub'
import { BookOpen, Scale, Terminal, HeartHandshake, ArrowLeft, Home, Star } from 'lucide-react'

// Define static slugs to pre-render at build time
export async function generateStaticParams() {
  return Object.keys(infoPages).map((slug) => ({
    slug,
  }))
}

// Generate dynamic metadata for each path
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = infoPages[slug]
  if (!page) return {}

  return {
    title: `${page.title}`,
    description: page.description,
    alternates: {
      canonical: `/${slug}`,
    },
  }
}

const CATEGORIES = [
  {
    id: 'guides' as const,
    label: 'Guides & Manuals',
    icon: BookOpen,
  },
  {
    id: 'legal' as const,
    label: 'Legal & Policies',
    icon: Scale,
  },
  {
    id: 'technical' as const,
    label: 'Technical Info',
    icon: Terminal,
  },
  {
    id: 'support' as const,
    label: 'Support & Feedback',
    icon: HeartHandshake,
  },
]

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
    <div className="min-h-screen bg-secondary-900 text-secondary-100 font-sans flex flex-col">
      {/* ── Top Header Navigation ── */}
      <header className="sticky top-0 z-50 bg-secondary-900/90 backdrop-blur-md border-b border-secondary-800 py-4 px-6 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 text-secondary-200 hover:text-primary-500 font-orbitron font-black tracking-tight text-lg transition-colors no-underline"
        >
          <img src="/logo.png" alt="Logo" className="w-7 h-7 object-contain rounded" />
          <span>Snake &amp; Ladder</span>
        </Link>
        <div className="flex gap-3">
          <Link
            href="/"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary-800 hover:bg-secondary-750 border border-secondary-700 hover:border-secondary-600 text-xs font-bold rounded-lg transition-colors text-secondary-200 no-underline"
          >
            <Home size={14} />
            <span>Home</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 hover:bg-primary-500 text-xs font-black rounded-lg transition-colors text-white no-underline shadow-sm"
          >
            <ArrowLeft size={14} />
            <span>Play Game</span>
          </Link>
        </div>
      </header>

      {/* ── Main Layout Wrapper ── */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col lg:flex-row gap-8">

        {/* ── Left Sidebar Navigation (Desktop) ── */}
        <aside className="w-full lg:w-72 shrink-0 flex flex-col gap-6">
          {CATEGORIES.map((cat) => {
            const catPages = Object.values(infoPages).filter((p) => p.category === cat.id)
            const Icon = cat.icon

            return (
              <div key={cat.id} className="bg-secondary-850/40 border border-secondary-800/60 rounded-xl p-4">
                <h4 className="flex items-center gap-2 text-[0.68rem] font-black uppercase tracking-wider text-secondary-400 mb-3 font-sans pb-1.5 border-b border-secondary-800/40">
                  <Icon size={13} className="text-primary-500" />
                  <span>{cat.label}</span>
                </h4>
                <ul className="space-y-1 p-0 m-0 list-none">
                  {catPages.map((page) => (
                    <li key={page.slug}>
                      <Link
                        href={`/${page.slug}`}
                        className={`block px-3 py-2 rounded-lg text-xs font-bold transition-all no-underline ${page.slug === activePage.slug
                            ? 'bg-primary-950/20 border border-primary-800/40 text-primary-400 font-extrabold'
                            : 'text-secondary-400 hover:text-secondary-200 hover:bg-secondary-800/30'
                          }`}
                      >
                        {page.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </aside>

        {/* ── Right Content Container ── */}
        <main className="flex-1 min-w-0">
          <article className="bg-secondary-850 border border-secondary-800 rounded-2xl p-6 md:p-10 shadow-sm font-inter text-secondary-300">
            {/* Header */}
            <header className="mb-8 pb-6 border-b border-secondary-800/60">
              <span className="text-[0.62rem] font-bold text-primary-500 uppercase tracking-wider bg-primary-950/30 px-2.5 py-1 rounded border border-primary-900/30">
                {CATEGORIES.find((c) => c.id === activePage.category)?.label}
              </span>
              <h1 className="text-3xl font-black font-sans text-secondary-100 tracking-tight mt-3 mb-2 uppercase">
                {activePage.title}
              </h1>
              <p className="text-sm text-secondary-400 font-medium leading-relaxed">
                {activePage.description}
              </p>
            </header>

            {/* Sections */}
            <div className="space-y-8">
              {activePage.sections.map((sect, idx) => (
                <section key={idx} className="space-y-4">
                  {sect.heading && (
                    <h2 className="text-lg font-bold font-sans text-secondary-100 uppercase tracking-wide">
                      {sect.heading}
                    </h2>
                  )}
                  {sect.paragraphs.map((p, pIdx) => (
                    <p key={pIdx} className="text-sm leading-relaxed text-secondary-400">
                      {p}
                    </p>
                  ))}

                  {sect.listItems && sect.listItems.length > 0 && (
                    sect.listType === 'ordered' ? (
                      <ol className="list-decimal list-inside space-y-2 text-sm text-secondary-400 pl-2">
                        {sect.listItems.map((item, itemIdx) => (
                          <li key={itemIdx} className="leading-relaxed">{item}</li>
                        ))}
                      </ol>
                    ) : (
                      <ul className="list-disc list-inside space-y-2 text-sm text-secondary-400 pl-2">
                        {sect.listItems.map((item, itemIdx) => (
                          <li key={itemIdx} className="leading-relaxed">{item}</li>
                        ))}
                      </ul>
                    )
                  )}
                </section>
              ))}

              {/* Dynamic Interactive Form Integrations */}
              {activePage.slug === 'contact' && (
                <section className="mt-8 pt-8 border-t border-secondary-800/40">
                  <SupportHub />
                </section>
              )}
            </div>
          </article>

          {/* ── Contextual Internal Links footer (EEAT verification flow) ── */}
          {relatedPages.length > 0 && (
            <div className="mt-8 p-6 bg-secondary-850/30 border border-secondary-800/60 rounded-xl">
              <h4 className="text-xs font-bold text-secondary-200 uppercase tracking-wide mb-3 font-sans">
                Related Resources in this section:
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {relatedPages.slice(0, 3).map((page) => (
                  <Link
                    key={page.slug}
                    href={`/${page.slug}`}
                    className="p-3 bg-secondary-900/50 hover:bg-secondary-800/40 border border-secondary-800 rounded-lg text-xs font-bold text-primary-400 hover:text-primary-350 no-underline transition-all"
                  >
                    {page.title} &rarr;
                  </Link>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Footer copyright */}
      <footer className="bg-secondary-950 border-t border-secondary-800 py-8 px-4 mt-auto">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Community Badges Block */}
          <div className="p-5 bg-secondary-900/60 border border-secondary-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
            <div>
              <h4 className="text-xs font-bold text-secondary-100 uppercase tracking-wider font-sans mb-0.5">
                Support Our Open-Source Game
              </h4>
              <p className="text-[0.7rem] text-secondary-400 font-medium">
                Upvote us on Peerlist or star the repository on GitHub!
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 shrink-0">
              <a
                href="https://peerlist.io/theajthakur/project/snake--ladder--online-multiplayer-game"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center hover:scale-[1.02] transition-transform"
              >
                <img
                  src="https://peerlist.io/api/v1/projects/embed/PRJHBARQADJDB8BK73O7ERP8D7KMQR?showUpvote=true&theme=light"
                  alt="Snake & Ladder - Online Multiplayer Game"
                  style={{ width: 'auto', height: '44px' }}
                  className="rounded-xl shadow-sm"
                />
              </a>
              <a
                href="https://github.com/theajthakur/Snake-Ladder"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3.5 py-2 bg-secondary-850 hover:bg-secondary-800 border border-secondary-700 hover:border-primary-500/50 rounded-xl text-xs font-bold text-secondary-200 hover:text-white transition-all duration-200 hover:scale-[1.02] group shadow-sm h-[44px]"
              >
                <svg className="w-4 h-4 fill-current text-secondary-300 group-hover:text-white transition-colors" viewBox="0 0 24 24" aria-hidden="true">
                  <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.137 20.162 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
                </svg>
                <span>Star on GitHub</span>
                <Star size={13} className="text-amber-400 fill-amber-400 group-hover:scale-110 transition-transform duration-200 ml-0.5" />
              </a>
            </div>
          </div>

          {/* Copyright line */}
          <div className="flex flex-col sm:flex-row justify-between items-center text-xs text-secondary-500 gap-4 text-center sm:text-left pt-2">
            <p>© {new Date().getFullYear()} Snake &amp; Ladder Online. All rights reserved.</p>
            <div className="flex gap-4 flex-wrap justify-center">
              <Link href="/privacy" className="hover:text-secondary-400">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-secondary-400">Terms &amp; Conditions</Link>
              <Link href="/contact" className="hover:text-secondary-400">Support</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
