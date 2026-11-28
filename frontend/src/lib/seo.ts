import type { Category, Product, Review } from '@/types/store';
import { SITE } from '@/config/site';
import { getSiteOrigin } from '@/features/products/services/catalog.service';
import { getEffectivePrice } from '@/lib/storeLogic';
import { getCurrencyOption, roundForCurrency } from '@/utils/currency';

/**
 * Shared metadata, URL and Schema.org builders for the storefront.
 *
 * Everything here is derived from real catalogue data (name, category, brand,
 * price, stock, images) so product and category pages never repeat a generic
 * title or claim something the shop cannot back up.
 */

export const CATEGORY_PAGE_SIZE = 9;

export function absoluteUrl(path = '/'): string {
  const origin = getSiteOrigin();
  if (!path) return origin;
  if (/^https?:\/\//i.test(path)) return path;
  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function productPath(slug: string): string {
  return `/product/${encodeURIComponent(slug)}`;
}

export function categoryPath(slug: string): string {
  return `/category/${encodeURIComponent(slug)}`;
}

export function categoryPagePath(slug: string, page: number): string {
  return page <= 1 ? categoryPath(slug) : `${categoryPath(slug)}/page/${page}`;
}

/** Squeezes whitespace and clips copy on a word boundary for meta descriptions. */
export function clampText(text: string, max: number): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean || max <= 0) return '';
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const base = lastSpace > max * 0.5 ? cut.slice(0, lastSpace) : cut;
  return `${base.replace(/[\s,.;:!-]+$/, '')}…`;
}

/** ISO-coded price, e.g. "RWF 40,600" or "USD 29.00", for copy and metadata. */
export function formatSeoPrice(amount: number, currency?: string | null): string {
  const code = getCurrencyOption(currency).code;
  const option = getCurrencyOption(code);
  const value = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: option.decimals,
    maximumFractionDigits: option.decimals,
  }).format(roundForCurrency(amount, code));
  return `${code} ${value}`;
}

export function productPriceLabel(product: Product): string {
  return formatSeoPrice(getEffectivePrice(product), product.currency);
}

export function productBrand(product: Product): string {
  return product.sellerName?.trim() || SITE.name;
}

/**
 * Only a title that already targets the Rwandan market is treated as a
 * deliberate override. Placeholders from older releases ("| TeeStore",
 * "| E-shop All") are replaced with copy generated from current data.
 */
function isLegacySeoTitle(product: Product): boolean {
  const title = product.seoTitle?.trim();
  if (!title || title === product.name) return true;
  return !/rwanda/i.test(title);
}

function isLegacySeoDescription(product: Product): boolean {
  const description = product.seoDescription?.trim();
  if (!description) return true;
  const plain = (product.description || '').replace(/\s+/g, ' ').trim();
  if (!plain) return false;
  if (description === plain) return true;
  // Records created before this change stored a truncated copy of the product
  // description, which carries no price, seller or market context.
  const stripped = description.replace(/…$/, '').trim();
  return stripped.length >= Math.min(60, plain.length) && plain.startsWith(stripped);
}

export type ProductSeo = {
  title: string;
  description: string;
  keywords: string[];
};

/**
 * Unique, data-backed title and description for a product page. Admin-written
 * copy wins when it is richer than the old generated placeholder.
 */
export function deriveProductSeo(product: Product): ProductSeo {
  const category = product.categoryName?.trim() || 'Products';
  const brand = productBrand(product);
  const price = productPriceLabel(product);
  const inStock = product.stock > 0;
  const details = (product.description || '').replace(/\s+/g, ' ').trim();

  let generatedTitle = `${product.name} — ${category} in Rwanda | ${SITE.name}`;
  if (generatedTitle.length > 68) {
    generatedTitle = `${product.name} — ${category} | ${SITE.name}`;
  }
  if (generatedTitle.length > 70) {
    generatedTitle = `${clampText(product.name, 55)} | ${SITE.name}`;
  }
  const generatedDescription = clampText(
    `Buy ${product.name} online in Rwanda from ${brand}. ${category} price: ${price}. ` +
      `${inStock ? 'In stock' : 'Currently out of stock'} at ${SITE.name}. ${details}`,
    158,
  );

  return {
    title: isLegacySeoTitle(product) ? generatedTitle : product.seoTitle.trim(),
    description: isLegacySeoDescription(product)
      ? generatedDescription
      : clampText(product.seoDescription, 300),
    keywords: [
      product.name,
      `${product.name} price in Rwanda`,
      `buy ${product.name} Rwanda`,
      `${category} Rwanda`,
      ...(product.sizes ?? []).slice(0, 2).map((size) => `${product.name} size ${size}`),
      `${category} Kigali`,
    ].slice(0, 8),
  };
}

export type CategorySeo = {
  title: string;
  description: string;
  intro: string;
  heading: string;
};

export function deriveCategorySeo(category: Pick<Category, 'name' | 'description' | 'productCount'>): CategorySeo {
  const name = category.name;
  const count = category.productCount ?? 0;
  const description = clampText(category.description || '', 180);

  return {
    title: `${name} in Rwanda — Buy Online | ${SITE.name}`,
    description: clampText(
      `Shop ${name.toLowerCase()} online in Rwanda at ${SITE.name}. ${description} ` +
        `Compare ${count > 0 ? `${count} ` : ''}${name.toLowerCase()} prices in Rwandan francs (RWF) and buy from verified sellers.`,
      158,
    ),
    heading: `${name} in Rwanda`,
    intro:
      `${description || `Browse the ${name.toLowerCase()} range at ${SITE.name}.`} ` +
      `${count > 0 ? `${count} ${name.toLowerCase()} ${count === 1 ? 'product is' : 'products are'} listed` : 'Products are listed'} ` +
      `by verified sellers, with prices you can view in Rwandan francs (RWF). Order online in Rwanda and follow your delivery from checkout.`,
  };
}

/* ------------------------------------------------------------------ *
 * Schema.org (JSON-LD)
 * ------------------------------------------------------------------ */

type JsonLdNode = Record<string, unknown>;

export function organizationNode(): JsonLdNode {
  const origin = getSiteOrigin();
  return {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: SITE.name,
    url: origin,
    description: SITE.organizationDescription,
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl('/images/e-shop-logo.svg'),
      width: 512,
      height: 512,
    },
    email: SITE.supportEmail,
    areaServed: { '@type': 'Country', name: SITE.market.country },
    knowsLanguage: [...SITE.market.languages],
  };
}

export function websiteNode(): JsonLdNode {
  const origin = getSiteOrigin();
  return {
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    url: origin,
    name: SITE.name,
    description: SITE.description,
    inLanguage: SITE.defaultLanguage,
    publisher: { '@id': `${origin}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${origin}/catalog?search={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbNode(items: Array<{ name: string; path: string }>): JsonLdNode {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function productBreadcrumbs(product: Product): Array<{ name: string; path: string }> {
  return [
    { name: 'Home', path: '/' },
    { name: product.categoryName || 'Products', path: categoryPath(product.categorySlug) },
    { name: product.name, path: productPath(product.slug) },
  ];
}

function productSpecifications(product: Product): JsonLdNode[] {
  const specs: JsonLdNode[] = [
    { '@type': 'PropertyValue', name: 'Category', value: product.categoryName },
    { '@type': 'PropertyValue', name: 'Availability', value: product.stock > 0 ? 'In stock' : 'Out of stock' },
    { '@type': 'PropertyValue', name: 'Stock', value: String(product.stock) },
    { '@type': 'PropertyValue', name: 'Price', value: productPriceLabel(product) },
  ];
  if (product.sizes?.length) {
    specs.push({ '@type': 'PropertyValue', name: 'Sizes', value: product.sizes.join(', ') });
  }
  if (product.colors?.length) {
    specs.push({ '@type': 'PropertyValue', name: 'Colours', value: product.colors.map((c) => c.name).join(', ') });
  }
  specs.push({ '@type': 'PropertyValue', name: 'Product code', value: product.slug });
  return specs;
}

function reviewNodes(reviews: Review[]): JsonLdNode[] {
  return reviews
    .filter((review) => review.rating >= 1 && review.rating <= 5 && Boolean(review.userName))
    .slice(0, 5)
    .map((review) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: review.userName },
      reviewRating: {
        '@type': 'Rating',
        ratingValue: review.rating,
        bestRating: 5,
        worstRating: 1,
      },
      ...(review.comment ? { reviewBody: clampText(review.comment, 900) } : {}),
      datePublished: review.createdAt,
    }));
}

/**
 * Product + Offer graph. Ratings and reviews are attached only when the API
 * returned genuine reviews, so no page invents social proof.
 */
export function productJsonLd(product: Product, reviews: Review[] = []): JsonLdNode {
  const url = absoluteUrl(productPath(product.slug));
  const brand = productBrand(product);
  const inStock = product.stock > 0;
  const genuineReviews = reviewNodes(reviews);

  const productNode: JsonLdNode = {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    description: product.description,
    image: product.images.map((image) => absoluteUrl(image)),
    url,
    sku: product.slug,
    category: product.categoryName,
    brand: { '@type': 'Brand', name: brand },
    additionalProperty: productSpecifications(product),
    offers: {
      '@type': 'Offer',
      '@id': `${url}#offer`,
      url,
      price: getEffectivePrice(product).toFixed(2),
      priceCurrency: product.currency || SITE.defaultCurrency,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: brand },
    },
  };

  const hasRating = product.reviewCount > 0 && product.ratingAvg > 0;
  if (hasRating) {
    productNode.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(product.ratingAvg.toFixed(1)),
      reviewCount: product.reviewCount,
      bestRating: 5,
      worstRating: 1,
    };
  }
  if (genuineReviews.length > 0) {
    productNode.review = genuineReviews;
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [organizationNode(), websiteNode(), productNode, breadcrumbNode(productBreadcrumbs(product))],
  };
}

/** CollectionPage + ItemList for a category (or a page of one). */
export function categoryJsonLd(
  category: Pick<Category, 'name' | 'slug' | 'description' | 'productCount'>,
  products: Product[],
  page: number,
  totalPages: number,
): JsonLdNode {
  const url = absoluteUrl(categoryPagePath(category.slug, page));
  const description = deriveCategorySeo(category).description;
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Catalogue', path: '/catalog' },
    { name: category.name, path: categoryPath(category.slug) },
  ];
  if (page > 1) crumbs.push({ name: `Page ${page}`, path: categoryPagePath(category.slug, page) });

  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      websiteNode(),
      {
        '@type': 'CollectionPage',
        '@id': url,
        url,
        name: deriveCategorySeo(category).title,
        description,
        isPartOf: { '@id': `${getSiteOrigin()}/#website` },
        inLanguage: SITE.defaultLanguage,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: products.length,
          ...(products.length > 0
            ? {
                itemListElement: products.map((product, index) => ({
                  '@type': 'ListItem',
                  position: (page - 1) * CATEGORY_PAGE_SIZE + index + 1,
                  name: product.name,
                  url: absoluteUrl(productPath(product.slug)),
                })),
              }
            : {}),
        },
        ...(totalPages > 1
          ? {
              // Crawlable pagination links are also exposed in the HTML; this
              // points answer engines at the last page of the collection.
              significantLink: absoluteUrl(categoryPagePath(category.slug, totalPages)),
            }
          : {}),
      },
      breadcrumbNode(crumbs),
    ],
  };
}

/** Home page ItemList so the feed's first page is understood as a product list. */
export function productListJsonLd(products: Product[], listName: string): JsonLdNode {
  const origin = getSiteOrigin();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      websiteNode(),
      {
        '@type': 'ItemList',
        '@id': `${origin}/#featured-products`,
        name: listName,
        itemListElement: products.map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: product.name,
          url: absoluteUrl(productPath(product.slug)),
          image: absoluteUrl(product.images[0] || SITE.shareImage),
        })),
      },
    ],
  };
}
