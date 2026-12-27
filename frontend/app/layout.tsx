import type { Metadata } from "next";
import { Orbitron, Inter, Poppins } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { HOME_DESCRIPTION, HOME_TITLE, OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // The home page ranks with this title: change it only with search data to back it up
  title: {
    default: HOME_TITLE,
    template: "%s | Snake & Ladder Online",
  },
  description: HOME_DESCRIPTION,
  verification: {
    google: "4KbWa_GQ_ndY6lWKMs3Q_4OPH2G3l3nGNULREVlY2uw",
  },
  other: {
    "google-adsense-account": "ca-pub-5937619927122903",
    "yandex-verification": "10a5809c629d77b4"
  },
  // No canonical here: every page sets its own, so error pages never point at the home page
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: SITE_NAME,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    images: [OG_IMAGE.url],
  },
  robots: {
    "max-image-preview": "large",
    "max-video-preview": -1,
    "max-snippet": -1,
  },
};

import CursorManager from "@/app/_components/CursorManager";
import ConsentDialog from "@/app/_components/ConsentDialog";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
      </head>
      <body className="m-0 p-0 bg-secondary-900 text-secondary-100 min-h-screen">
        <CursorManager />
        <Analytics />
        <SpeedInsights />
        {children}
        <ConsentDialog />
      </body>
    </html>
  );
}

