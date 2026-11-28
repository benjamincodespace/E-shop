import type { Category, Product, Review } from '@/types/store';
import { SITE } from '@/config/site';

export function getSiteOrigin(): string {
  // VERCEL_URL points at the current Vercel deployment (preview URLs included),
  // so metadata and sitemap links stay absolute even before a custom domain is
  // attached. Set NEXT_PUBLIC_APP_URL in production to pin the canonical domain.
  const raw =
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

async function fetchServerProductsPage(page: number, limit: number): Promise<ProductsPage | null> {
  try {
    const res = await fetch(`${getInternalApiUrl()}/api/products?page=${page}&limit=${limit}`, {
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

// The API caps a page at 100 products, so walk the pages to load the complete
// catalogue instead of silently stopping at the first hundred.
export async function fetchServerProducts(limit = 100): Promise<Product[]> {
  const perPage = Math.min(Math.max(limit, 1), 100);
  const first = await fetchServerProductsPage(1, perPage);
  if (!first) return [];
  const all = [...(first.products || [])];
  const totalPages = first.pagination?.totalPages ?? 1;
  for (let page = 2; page <= totalPages && page <= 50; page++) {
    const next = await fetchServerProductsPage(page, perPage);
    if (!next || !next.products || next.products.length === 0) break;
    all.push(...next.products);
  }
  return all;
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
  try {
    const res = await fetch(`${getInternalApiUrl()}/api/products/${encodeURIComponent(slug)}`, {
      next: { revalidate: SITE.catalogRevalidateSeconds },
    });
    if (!res.ok) return null;
    return (await res.json()) as {
      product: Product;
      reviews: Review[];
      ratingSummary: {
        average: number;
        total: number;
        breakdown: Array<{ stars: number; count: number; percentage: number }>;
      };
    };
  } catch {
    return null;
  }
}
