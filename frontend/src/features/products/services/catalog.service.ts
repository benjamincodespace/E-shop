import type { Category, Product, Review } from '@/types/store';
import { SITE } from '@/config/site';

export function getSiteOrigin(): string {
  // The canonical origin, in priority order:
  // 1. SITE_CANONICAL_URL — explicit override for a custom domain.
  // 2. VERCEL_PROJECT_PRODUCTION_URL — the project's own production domain, so
  //    previews and stale NEXT_PUBLIC_APP_URL values never win on Vercel.
  // 3. NEXT_PUBLIC_APP_URL / APP_URL — Cloudflare Workers and other hosts.
  // 4. VERCEL_URL — fallback for a deployment before env is configured.
  const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL?.replace(/^https?:\/\//, '');
  const raw =
    process.env.SITE_CANONICAL_URL ||
    (vercelProduction ? `https://${vercelProduction}` : '') ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');
  return raw.replace(/\/+$/, '');
}

export function getInternalApiUrl(): string {
  const raw = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
  return raw.replace(/\/+$/, '');
}

export async function fetchServerCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${getInternalApiUrl()}/api/categories`, {
      next: { revalidate: SITE.catalogRevalidateSeconds },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { categories?: Category[] };
    return data.categories || [];
  } catch {
    return [];
  }
}

export type ProductsPage = {
  products: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore?: boolean;
    nextPage?: number;
  };
};

function buildPageQuery(params: {
  page: number;
  limit: number;
  category?: string;
  sort?: string;
}): string {
  const qs = new URLSearchParams({ page: String(params.page), limit: String(params.limit) });
  if (params.category) qs.set('category', params.category);
  if (params.sort) qs.set('sort', params.sort);
  return qs.toString();
}

async function fetchServerProductsPage(
  page: number,
  limit: number,
  category?: string,
): Promise<ProductsPage | null> {
  try {
    const res = await fetch(`${getInternalApiUrl()}/api/products?${buildPageQuery({ page, limit, category })}`, {
      next: { revalidate: SITE.catalogRevalidateSeconds },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<ProductsPage>;
    return {
      products: data.products || [],
      pagination: data.pagination || {
        page,
        limit,
        total: data.products?.length ?? 0,
        totalPages: 1,
        hasMore: false,
        nextPage: 0,
      },
    };
  } catch {
    return null;
  }
}

// One page straight from the API, metadata included, for server-rendered
// first paint of a paged feed.
export async function fetchServerProductPage(page = 1, limit = 9): Promise<ProductsPage> {
  const data = await fetchServerProductsPage(page, limit);
  return data ?? {
    products: [],
    pagination: { page, limit, total: 0, totalPages: 1, hasMore: false, nextPage: 0 },
  };
}

// One page of a single category, used by the crawlable category landing pages.
export async function fetchServerCategoryPage(
  categorySlug: string,
  page = 1,
  limit = 9,
): Promise<ProductsPage> {
  const data = await fetchServerProductsPage(page, limit, categorySlug);
  return data ?? {
    products: [],
    pagination: { page, limit, total: 0, totalPages: 1, hasMore: false, nextPage: 0 },
  };
}

// The API caps a page at 100 products, so walk the pages to load the complete
// catalogue instead of silently stopping at the first hundred.
export async function fetchServerProducts(limit = 100): Promise<Product[]> {
  const perPage = Math.min(Math.max(limit, 1), 100);
  const first = await fetchServerProductsPage(1, perPage);
  if (!first) return [];
  const all = [...(first.products || [])];
  const totalPages = first.pagination?.totalPages ?? 1;
  for (let page = 2; page <= totalPages && page <= 200; page++) {
    const next = await fetchServerProductsPage(page, perPage);
    if (!next || !next.products || next.products.length === 0) break;
    all.push(...next.products);
  }
  return all;
}

export type ServerProductResult =
  | {
      status: 'ok';
      product: Product;
      reviews: Review[];
      ratingSummary: {
        average: number;
        total: number;
        breakdown: Array<{ stars: number; count: number; percentage: number }>;
      };
    }
  | { status: 'not-found' }
  | { status: 'error' };

/**
 * Distinguishes an archived/unknown slug (real 404) from an API outage, so a
 * deleted product stops being indexed without 404ing the whole catalogue when
 * the backend is briefly unreachable.
 */
export async function fetchServerProductResult(slug: string): Promise<ServerProductResult> {
  try {
    const res = await fetch(`${getInternalApiUrl()}/api/products/${encodeURIComponent(slug)}`, {
      next: { revalidate: SITE.catalogRevalidateSeconds },
    });
    if (res.status === 404) return { status: 'not-found' };
    if (!res.ok) return { status: 'error' };
    const data = (await res.json()) as {
      product: Product;
      reviews: Review[];
      ratingSummary: {
        average: number;
        total: number;
        breakdown: Array<{ stars: number; count: number; percentage: number }>;
      };
    };
    if (!data?.product) return { status: 'not-found' };
    return {
      status: 'ok',
      product: data.product,
      reviews: data.reviews || [],
      ratingSummary: data.ratingSummary,
    };
  } catch {
    return { status: 'error' };
  }
}

export async function fetchServerProductBySlug(slug: string): Promise<{
  product: Product;
  reviews: Review[];
  ratingSummary: {
    average: number;
    total: number;
    breakdown: Array<{ stars: number; count: number; percentage: number }>;
  };
} | null> {
  const result = await fetchServerProductResult(slug);
  return result.status === 'ok'
    ? { product: result.product, reviews: result.reviews, ratingSummary: result.ratingSummary }
    : null;
}
