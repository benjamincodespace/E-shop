import type { MetadataRoute } from 'next';
import { getSiteOrigin } from '@/features/products/services/catalog.service';

const PRIVATE_PATHS = [
  '/admin',
  '/admin/',
  '/api/',
  '/cart',
  '/checkout',
  '/favorites',
  '/orders',
  '/settings',
  '/signup',
  '/account',
  '/_next/',
];

// Filtering, sorting and search views duplicate the crawlable category pages,
// so they stay out of the index while their links are still followed.
const DUPLICATE_QUERY_PATHS = [
  '/*?search=',
  '/*?sort=',
  '/*?priceRange=',
  '/*?category=',
  '/*?page=',
  '/*&search=',
  '/*&sort=',
  '/*&priceRange=',
];

// Crawlers that power AI answers are welcome on public product pages.
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'ClaudeBot',
  'Claude-Web',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
];

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteOrigin();

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/catalog', '/category/', '/product/', '/about', '/llms.txt', '/merchant-feed.xml', '/sitemap.xml'],
        disallow: [...PRIVATE_PATHS, ...DUPLICATE_QUERY_PATHS],
      },
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: ['/', '/catalog', '/category/', '/product/', '/about', '/llms.txt'],
        disallow: PRIVATE_PATHS,
      })),
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
