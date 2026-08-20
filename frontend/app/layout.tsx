import type { Metadata } from "next";
import { Orbitron, Inter, Poppins } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const baseUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || "https://www.snakeladder.me";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "🐍 Play Snake & Ladder Online - Multiplayer Board Game 🎲",
    template: "%s | Snake & Ladder Online 🐍",
  },
  description:
    "Play browser snakes and ladders no download! A simple snakes and ladders for students and friends, and a customizable snakes and ladders game with real-time multiplayer lobbies.",
  keywords: [
    "play browser snakes and ladders no download",
    "simple snakes and ladders for students",
    "customizable snakes and ladders game",
    "online multiplayer games",
    "multiplayer browser games",
    "snake and ladder",
    "snake & ladder",
    "snake ladder online",
    "dice games",
    "board games",
    "two-player online games",
    "play with friends",
    "free online games",
    "real-time multiplayer games",
  ],
  verification: {
    google: "4KbWa_GQ_ndY6lWKMs3Q_4OPH2G3l3nGNULREVlY2uw",
  },
  other: {
    "google-adsense-account": "ca-pub-5937619927122903",
    "yandex-verification": "10a5809c629d77b4"
  },
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/logo.png",
  },
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: baseUrl,
    title: "🐍 Play Snake & Ladder Online - Multiplayer Board Game 🎲",
    description:
      "Play browser snakes and ladders no download! A simple snakes and ladders for students and a customizable snakes and ladders game with real-time multiplayer lobbies.",
    siteName: "Snake & Ladder Online",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Snake & Ladder Online Multiplayer Game Banner",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "🐍 Play Snake & Ladder Online - Multiplayer Board Game 🎲",
    description:
      "Play browser snakes and ladders no download! A simple snakes and ladders for students and a customizable snakes and ladders game with real-time multiplayer.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-video-preview": -1,
      "max-snippet": -1,
    },
  },
};

import CursorManager from "@/app/_components/CursorManager";
import ConsentDialog from "@/app/_components/ConsentDialog";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Snake & Ladder Online",
    "url": baseUrl,
  };

  const gameSchema = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    "name": "Snake & Ladder Online",
    "description":
      "Play browser snakes and ladders no download! A simple snakes and ladders for students and a customizable snakes and ladders game with real-time multiplayer.",
    "genre": ["Board Game", "Dice Game", "Multiplayer Game"],
    "playMode": ["SinglePlayer", "MultiPlayer", "CoOp"],
    "numberOfPlayers": {
      "@type": "QuantitativeValue",
      "minValue": "1",
      "maxValue": "4"
    },
    "applicationCategory": "Game",
    "operatingSystem": "Web Browser",
    "gamePlatform": "Web Browser",
    "url": baseUrl,
    "image": `${baseUrl}/logo.png`,
    "keywords": "play browser snakes and ladders no download, simple snakes and ladders for students, customizable snakes and ladders game",
    "author": {
      "@type": "Organization",
      "name": "Snake & Ladder Multiplayer Team",
    },
    "offers": {
      "@type": "Offer",
      "price": "0.00",
      "priceCurrency": "USD",
      "category": "free",
    },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "How do I play Snake and Ladder online with friends?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text":
            "To play with friends, select the 'Online Multiplayer' mode on the home screen, click 'Create Room' to generate a unique session invite code, and share this code with your friends. They can select 'Join Room' and enter your code to connect in real-time.",
        },
      },
      {
        "@type": "Question",
        "name": "Can I play Snake and Ladder offline on the same device?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text":
            "Yes! The game features a 'Local Offline' mode where 1 to 4 players can take turns rolling the dice and playing on the same screen, perfect for playing locally with family and friends.",
        },
      },
      {
        "@type": "Question",
        "name": "What is the Dice Prediction Panel?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text":
            "The Prediction Panel is a strategic helper that highlights potential landing cells on the board for future rolls of 2 through 6. It highlights snake heads in red and ladder bases in green, letting you anticipate risky or rewarding moves.",
        },
      },
    ],
  };

  return (
    <html
      lang="en"
      className={`${poppins.variable} ${orbitron.variable} ${inter.variable} m-0 p-0`}
    >
      <head>
        {/* Google Consent Mode v2 Default Settings */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              window.gtag = function(){window.dataLayer.push(arguments);}
              window.gtag('consent', 'default', {
                'ad_storage': 'denied',
                'ad_user_data': 'denied',
                'ad_personalization': 'denied',
                'analytics_storage': 'denied'
              });
            `,
          }}
        />
        {/* Google tag (gtag.js) */}
        <script
          async
          src="https://www.googletagmanager.com/gtag/js?id=G-XSETY6LP77"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){window.dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-XSETY6LP77');
            `,
          }}
        />
        {/* Google AdSense & Certified Consent Management Platform (CMP) */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5937619927122903"
          crossOrigin="anonymous"
        />
      </head>
      <body className="m-0 p-0 bg-secondary-900 text-secondary-100 min-h-screen">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(gameSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
        <CursorManager />
        <Analytics />
        <SpeedInsights />
        {children}
        <ConsentDialog />
      </body>
    </html>
  );
}

