import type { MetadataRoute } from 'next';
import type { Product } from '@/types/store';
import {
  fetchServerCategories,
  fetchServerProducts,
  getSiteOrigin,
} from '@/features/products/services/catalog.service';
import { CATEGORY_PAGE_SIZE, categoryPagePath, categoryPath, productPath } from '@/lib/seo';

// Generated on request from the live catalogue so new and removed products are
// reflected immediately instead of at the next build.
export const dynamic = 'force-dynamic';

function latestUpdate(products: Product[]): Date | null {
  let latest: Date | null = null;
  for (const product of products) {
    if (!product.updatedAt) continue;
    const updated = new Date(product.updatedAt);
    if (Number.isNaN(updated.getTime())) continue;
    if (!latest || updated > latest) latest = updated;
  }
  return latest;
}

function withLastModified(updated: Date | null) {
  return updated ? { lastModified: updated } : {};
}

/**
 * Every public, indexable URL: all published products (walking API pages, so
 * the feed is not capped at the first request), each department, and each
 * crawlable department page. Unpublished and archived products never come back
 * from the API, so they disappear from the sitemap. `lastmod` is the newest
 * product update in that section, not the request time, so crawlers can trust it.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getSiteOrigin();

  const [categories, products] = await Promise.all([
    fetchServerCategories(),
    fetchServerProducts(100),
  ]);

  const catalogueUpdated = latestUpdate(products);

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${origin}/`,
      ...withLastModified(catalogueUpdated),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${origin}/catalog`,
      ...withLastModified(catalogueUpdated),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    // Static editorial page: no lastModified rather than a false "changed today".
    { url: `${origin}/about`, changeFrequency: 'monthly', priority: 0.5 },
  ];

  for (const category of categories) {
    const updated = latestUpdate(products.filter((product) => product.categorySlug === category.slug));
    const count = category.productCount ?? 0;
    const totalPages = Math.max(1, Math.ceil(count / CATEGORY_PAGE_SIZE));
    for (let page = 1; page <= totalPages; page++) {
      entries.push({
        url: `${origin}${categoryPagePath(category.slug, page)}`,
        ...withLastModified(updated),
        changeFrequency: 'weekly',
        priority: page === 1 ? 0.8 : 0.5,
      });
    }
  }

  for (const product of products) {
    if (!product.published || !product.slug) continue;
    entries.push({
      url: `${origin}${productPath(product.slug)}`,
      ...(product.updatedAt ? { lastModified: new Date(product.updatedAt) } : {}),
      changeFrequency: 'daily',
      priority: 0.85,
      images: product.images
        .filter(Boolean)
        .slice(0, 8)
        .map((image) => (image.startsWith('http') ? image : `${origin}${image}`)),
    });
  }

  return entries;
}
