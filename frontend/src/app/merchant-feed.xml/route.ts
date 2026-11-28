import {
  fetchServerProducts,
  getSiteOrigin,
} from '@/features/products/services/catalog.service';
import { SITE } from '@/config/site';
import { absoluteUrl, productPath } from '@/lib/seo';
import { getEffectivePrice } from '@/lib/storeLogic';

// Built from the live catalogue on every request so the feed never ships stale
// prices or removed products.
export const dynamic = 'force-dynamic';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * RSS 2.0 product feed for Google Merchant Center free listings. One item per
 * published product, with the same price, currency and availability shown on
 * the product page.
 */
export async function GET() {
  const origin = getSiteOrigin();
  const products = await fetchServerProducts(100);

  const items = products
    .filter((product) => product.published && product.slug)
    .map((product) => {
      const link = `${origin}${productPath(product.slug)}`;
      const effective = getEffectivePrice(product);
      const currency = product.currency || SITE.defaultCurrency;
      const description = (product.seoDescription || product.description || product.name).slice(0, 4999);
      return `    <item>
      <g:id>${escapeXml(product.slug)}</g:id>
      <g:title>${escapeXml(product.name.slice(0, 150))}</g:title>
      <g:description>${escapeXml(description)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(absoluteUrl(product.images[0] || SITE.shareImage))}</g:image_link>
      ${product.images[1] ? `<g:additional_image_link>${escapeXml(absoluteUrl(product.images[1]))}</g:additional_image_link>` : ''}
      <g:availability>${product.stock > 0 ? 'in stock' : 'out of stock'}</g:availability>
      <g:price>${effective.toFixed(2)} ${escapeXml(currency)}</g:price>
      <g:condition>new</g:condition>
      <g:brand>${escapeXml(product.sellerName || SITE.name)}</g:brand>
      <g:product_type>${escapeXml(product.categoryName)}</g:product_type>
      <g:identifier_exists>no</g:identifier_exists>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(SITE.name)} — products</title>
    <link>${escapeXml(origin)}</link>
    <description>${escapeXml(SITE.description)}</description>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
