import type { Metadata, Viewport } from 'next';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import { ToastStack } from '@/components/ToastStack';
import { ScrollActivity } from '@/components/ScrollActivity';
import { Analytics } from '@/components/Analytics';
import { getSiteOrigin } from '@/features/products/services/catalog.service';
import { SITE } from '@/config/site';

const siteOrigin = getSiteOrigin();

// Google Search Console verification. The token is committed so the tag is
// always present in the deployed HTML; an environment variable can override it
// for a different property.
const GOOGLE_SITE_VERIFICATION =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || 'fpRDMuXBQcdu4aX5KJGkYv20mkEZ4VLbdi0Z4r2Fr_w';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  applicationName: SITE.name,
  title: {
    default: SITE.title,
    template: `%s — ${SITE.name}`,
  },
  description: SITE.description,
  keywords: [...SITE.keywords],
  authors: [{ name: SITE.name, url: siteOrigin }],
  creator: SITE.name,
  publisher: SITE.name,
  category: 'shopping',
  // No layout-level canonical: every public page sets its own absolute
  // canonical so private and filtered views are never consolidated into "/".
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    url: siteOrigin,
    locale: 'en_RW',
    images: [
      {
        url: SITE.shareImage,
        width: 1200,
        height: 630,
        alt: `${SITE.name} — ${SITE.tagline}`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE.title,
    description: SITE.description,
    images: [SITE.shareImage],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  verification: {
    google: GOOGLE_SITE_VERIFICATION,
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { other: { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
      : {}),
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-RW">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white text-neutral-950 antialiased selection:bg-neutral-950 selection:text-white">
        <StoreProvider>
          <ScrollActivity />
          {children}
          <ToastStack />
        </StoreProvider>
        <Analytics />
      </body>
    </html>
  );
}
