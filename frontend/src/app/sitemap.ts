import type { MetadataRoute } from 'next';
import {
  fetchServerCategories,
  fetchServerProducts,
  getSiteOrigin,
} from '@/features/products/services/catalog.service';
import { CATEGORY_PAGE_SIZE, categoryPagePath, categoryPath, productPath } from '@/lib/seo';

// Generated on request from the live catalogue so new and removed products are
// reflected immediately instead of at the next build.
export const dynamic = 'force-dynamic';

/**
 * Every public, indexable URL the catalogue currently exposes: all published
 * products (walking API pages, so the feed is not capped at the first request),
 * each department, and each crawlable department page. Unpublished and archived
 * products never come back from the API, so they disappear from the sitemap.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getSiteOrigin();
  const now = new Date();

  const [categories, products] = await Promise.all([
    fetchServerCategories(),
    fetchServerProducts(100),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${origin}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${origin}/catalog`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${origin}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = [];
  for (const category of categories) {
    const productCount = category.productCount ?? 0;
    const totalPages = Math.max(1, Math.ceil(productCount / CATEGORY_PAGE_SIZE));
    if (productCount === 0) {
      // Keep an empty department listed once; it is still a real landing page.
      categoryRoutes.push({
        url: `${origin}${categoryPath(category.slug)}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.6,
      });
      continue;
    }
    for (let page = 1; page <= totalPages; page++) {
      categoryRoutes.push({
        url: `${origin}${categoryPagePath(category.slug, page)}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: page === 1 ? 0.8 : 0.5,
      });
    }
  }

  const productRoutes: MetadataRoute.Sitemap = products
    .filter((product) => product.published && product.slug)
    .map((product) => ({
      url: `${origin}${productPath(product.slug)}`,
      lastModified: product.updatedAt ? new Date(product.updatedAt) : now,
      changeFrequency: 'daily' as const,
      priority: 0.85,
      images: product.images
        .filter(Boolean)
        .slice(0, 8)
        .map((image) => (image.startsWith('http') ? image : `${origin}${image}`)),
    }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
