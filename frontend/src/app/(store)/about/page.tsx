import type { Metadata } from 'next';
import { AboutView } from '@/components/AboutView';
import { JsonLd } from '@/components/JsonLd';
import { absoluteUrl, breadcrumbNode, organizationNode, websiteNode } from '@/lib/seo';
import { getSiteOrigin } from '@/features/products/services/catalog.service';
import { SITE } from '@/config/site';

export const metadata: Metadata = {
  title: { absolute: 'About E-shop — Online Marketplace in Rwanda' },
  description:
    'E-shop is an online marketplace for electronics, clothing, food and more in Rwanda. See how sellers list products, prices are shown and orders are handled.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    title: 'About E-shop — Online Marketplace in Rwanda',
    description: SITE.organizationDescription,
    url: '/about',
    locale: 'en_RW',
    images: [
      {
        url: SITE.shareImage,
        width: SITE.shareImageWidth,
        height: SITE.shareImageHeight,
        alt: `${SITE.name} — ${SITE.tagline}`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About E-shop — Online Marketplace in Rwanda',
    description: SITE.organizationDescription,
    images: [SITE.shareImage],
  },
};

export default function AboutPage() {
  const origin = getSiteOrigin();

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            organizationNode(),
            websiteNode(),
            {
              '@type': 'AboutPage',
              '@id': `${absoluteUrl('/about')}#page`,
              url: absoluteUrl('/about'),
              name: 'About E-shop — Online Marketplace in Rwanda',
              description: SITE.organizationDescription,
              isPartOf: { '@id': `${origin}/#website` },
              mainEntity: { '@id': `${origin}/#organization` },
            },
            breadcrumbNode([
              { name: 'Home', path: '/' },
              { name: 'About', path: '/about' },
            ]),
          ],
        }}
      />
      <AboutView />
    </>
  );
}
