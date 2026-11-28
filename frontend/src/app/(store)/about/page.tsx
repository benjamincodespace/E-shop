import type { Metadata } from 'next';
import { AboutView } from '@/components/AboutView';
import { JsonLd } from '@/components/JsonLd';
import { breadcrumbNode, organizationNode } from '@/lib/seo';
import { SITE } from '@/config/site';

export const metadata: Metadata = {
  title: 'About E-shop — Online Marketplace in Rwanda',
  description:
    'E-shop is an online marketplace for electronics, clothing and food in Rwanda. Learn how sellers list products, how prices are shown and how orders are handled.',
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
  },
};

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            organizationNode(),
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
