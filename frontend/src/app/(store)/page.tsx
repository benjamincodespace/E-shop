import type { Metadata } from 'next';
import { StorefrontHome } from '@/components/StorefrontHome';
import { fetchServerCategories, fetchServerProductPage, getSiteOrigin } from '@/features/products/services/catalog.service';
import { PRODUCT_FEED_PAGE_SIZE } from '@/constants/shop';
import { JsonLd } from '@/components/JsonLd';
import { productListJsonLd } from '@/lib/seo';
import { SITE } from '@/config/site';

// The first feed page must be in the initial HTML, so the home page is rendered
// on request against the cached catalogue API rather than prerendered without
// API access at build time.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: {
    absolute: SITE.title,
  },
  description: SITE.description,
  keywords: [...SITE.keywords],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    url: getSiteOrigin(),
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
    title: SITE.title,
    description: SITE.description,
    images: [SITE.shareImage],
  },
};

export default async function HomePage() {
  const origin = getSiteOrigin();
  // Only the first feed page is server-rendered; the rest arrive as the shopper
  // scrolls, nine products per request.
  const [categories, productPage] = await Promise.all([
    fetchServerCategories(),
    fetchServerProductPage(1, PRODUCT_FEED_PAGE_SIZE),
  ]);

  return (
    <>
      <JsonLd data={productListJsonLd(productPage.products, `Latest products on ${SITE.name} in Rwanda`)} />
      <StorefrontHome
        initialCategories={categories}
        initialProducts={productPage.products}
        initialPagination={productPage.pagination}
      />
      {/* Crawlable department and product paths, present in the first HTML response. */}
      <nav aria-label="Browse departments" className="sr-only">
        <h2>Shop by department in Rwanda</h2>
        <ul>
          {categories.map((category) => (
            <li key={category.id}>
              <a href={`/category/${encodeURIComponent(category.slug)}`}>{category.name}</a>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Featured products" className="sr-only">
        <h2>Products available in Rwanda</h2>
        <ul>
          {productPage.products.map((product) => (
            <li key={product.id}>
              <a href={`/product/${encodeURIComponent(product.slug)}`}>{product.name}</a>
            </li>
          ))}
        </ul>
      </nav>
      <span className="sr-only">{origin} — online shopping in Rwanda.</span>
    </>
  );
}
