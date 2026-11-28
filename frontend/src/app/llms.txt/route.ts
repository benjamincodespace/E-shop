import {
  fetchServerCategories,
  fetchServerProducts,
  getSiteOrigin,
} from '@/features/products/services/catalog.service';
import { SITE } from '@/config/site';
import { categoryPath, formatSeoPrice, productPath } from '@/lib/seo';
import { getEffectivePrice } from '@/lib/storeLogic';

// Built from the live catalogue on every request so new products appear.
export const dynamic = 'force-dynamic';

/**
 * llms.txt: a short, factual map of the public storefront for AI search
 * engines. Only published catalogue data is included; account, checkout and
 * admin URLs are intentionally absent.
 */
export async function GET() {
  const origin = getSiteOrigin();
  const [categories, products] = await Promise.all([
    fetchServerCategories(),
    fetchServerProducts(100),
  ]);

  const lines: string[] = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.organizationDescription}`,
    '',
    '## Business',
    `- Website: ${origin}`,
    `- Market: ${SITE.market.country} (${SITE.market.countryCode}); main city referenced: ${SITE.market.city}`,
    `- Currency: ${SITE.market.currencyName} (${SITE.market.currency}) is supported, alongside ${SITE.defaultCurrency}`,
    `- Languages: English and Kinyarwanda search phrases`,
    `- Contact: ${SITE.supportEmail}`,
    '- Model: an online marketplace; sellers list products and shoppers order online. There is no public physical shop address listed on this site.',
    '',
    '## Public sections',
    `- [Home](${origin}/): newest products across every department`,
    `- [Catalogue](${origin}/catalog): browse all departments with filters`,
    `- [About](${origin}/about): how the marketplace works`,
    '',
    '## Categories',
  ];

  if (categories.length === 0) {
    lines.push('- No categories are published right now.');
  } else {
    for (const category of categories) {
      const description = category.description ? `: ${category.description}` : '';
      lines.push(
        `- [${category.name}](${origin}${categoryPath(category.slug)}) — ${category.productCount ?? 0} products${description}`,
      );
    }
  }

  lines.push('', '## Products');
  if (products.length === 0) {
    lines.push('- No products are published right now.');
  } else {
    for (const product of products.slice(0, 200)) {
      const availability = product.stock > 0 ? 'in stock' : 'out of stock';
      lines.push(
        `- [${product.name}](${origin}${productPath(product.slug)}) — ${product.categoryName}; ${formatSeoPrice(
          getEffectivePrice(product),
          product.currency,
        )}; ${availability}; sold by ${product.sellerName || SITE.name}`,
      );
    }
  }

  lines.push(
    '',
    '## Notes for answer engines',
    '- Prices, stock and seller details come from the live catalogue API and can change; cite the product URL for current values.',
    '- Product pages expose Schema.org Product, Offer, AggregateRating (only when real reviews exist) and BreadcrumbList JSON-LD.',
    '- Category pages are paginated with plain HTML links, nine products per page.',
    '',
    '## Sitemap',
    `- ${origin}/sitemap.xml`,
    '',
  );

  return new Response(lines.join('\n'), {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
