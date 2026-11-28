import { NextRequest, NextResponse } from 'next/server';
import {
  fetchServerCategories,
  fetchServerProducts,
  getSiteOrigin,
} from '@/features/products/services/catalog.service';
import { categoryPath, productPath } from '@/lib/seo';

/**
 * Submits public URLs to IndexNow (Bing, Yandex and other participants).
 *
 * Requires two environment variables:
 *   INDEXNOW_KEY    the key file served at /<key>.txt
 *   INDEXNOW_SECRET a shared secret the caller sends in x-indexnow-secret
 *
 * POST /api/indexnow        submits the whole public catalogue
 * POST /api/indexnow {"urls": ["/product/some-slug"]}
 */
export async function POST(request: NextRequest) {
  const key = process.env.INDEXNOW_KEY;
  const secret = process.env.INDEXNOW_SECRET;
  if (!key || !secret) {
    return NextResponse.json(
      { error: 'IndexNow is not configured. Set INDEXNOW_KEY and INDEXNOW_SECRET.' },
      { status: 503 },
    );
  }
  if (request.headers.get('x-indexnow-secret') !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const origin = getSiteOrigin();
  let requested: string[] = [];
  try {
    const body = (await request.json().catch(() => ({}))) as { urls?: unknown };
    if (Array.isArray(body?.urls)) {
      requested = body.urls.filter((url): url is string => typeof url === 'string');
    }
  } catch {
    requested = [];
  }

  let urlList: string[];
  if (requested.length > 0) {
    urlList = requested
      .map((url) => (url.startsWith('http') ? url : `${origin}${url.startsWith('/') ? '' : '/'}${url}`))
      .filter((url) => url.startsWith(origin));
  } else {
    const [products, categories] = await Promise.all([
      fetchServerProducts(100),
      fetchServerCategories(),
    ]);
    urlList = [
      `${origin}/`,
      `${origin}/catalog`,
      ...categories.map((category) => `${origin}${categoryPath(category.slug)}`),
      ...products.filter((product) => product.published).map((product) => `${origin}${productPath(product.slug)}`),
    ];
  }

  if (urlList.length === 0) {
    return NextResponse.json({ error: 'No public URLs to submit.' }, { status: 400 });
  }

  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: new URL(origin).host,
      key,
      keyLocation: `${origin}/${key}.txt`,
      urlList: urlList.slice(0, 10000),
    }),
  }).catch(() => null);

  if (!response) {
    return NextResponse.json({ error: 'IndexNow request failed.' }, { status: 502 });
  }

  return NextResponse.json(
    { submitted: urlList.length, indexNowStatus: response.status },
    { status: response.ok ? 200 : 502 },
  );
}
