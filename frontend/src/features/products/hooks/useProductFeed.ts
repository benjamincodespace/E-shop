'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import { PRODUCT_FEED_PAGE_SIZE } from '@/constants/shop';
import type { Product, SortOption } from '@/types/store';

export type FeedPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore?: boolean;
  nextPage?: number;
};

interface UseProductFeedOptions {
  search: string;
  sort: SortOption;
  initialProducts?: Product[];
  initialPagination?: FeedPagination;
  /** Sort the server rendered first page used, so it is only reused when it matches. */
  initialSort?: SortOption;
}

function mergeUnique(current: Product[], incoming: Product[]): Product[] {
  const seen = new Set(current.map((product) => product.id));
  const merged = [...current];
  for (const product of incoming) {
    if (!product?.id || seen.has(product.id)) continue;
    seen.add(product.id);
    merged.push(product);
  }
  return merged;
}

function morePagesExist(pagination: FeedPagination): boolean {
  const hasMore =
    typeof pagination.hasMore === 'boolean'
      ? pagination.hasMore
      : pagination.page < pagination.totalPages;
  return hasMore && pagination.total > 0;
}

/**
 * Loads the storefront feed one API page at a time (9 products per request)
 * and appends each page, so the browser never downloads the whole catalogue.
 *
 * Coordination rules:
 * - at most one pagination request is in flight at a time;
 * - a page that has already loaded is never requested again;
 * - a new search or sort invalidates the in-flight response instead of
 *   appending it to the new feed;
 * - products are deduplicated by id before they reach the grid.
 */
export function useProductFeed({
  search,
  sort,
  initialProducts = [],
  initialPagination,
  initialSort,
}: UseProductFeedOptions) {
  const query = search.trim();

  // The server rendered page is only usable as page 1 when it was ordered the
  // same way the feed is now. Reusing it under a different sort mixes two
  // orderings, which drops products that move into the server page and shows
  // others twice.
  const reuseInitialRef = useRef(
    initialProducts.length > 0 && (initialSort ?? 'newest') === sort,
  );

  const [items, setItems] = useState<Product[]>(() =>
    reuseInitialRef.current ? mergeUnique([], initialProducts) : [],
  );
  const [loading, setLoading] = useState(!reuseInitialRef.current);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPage, setFailedPage] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(() => {
    if (!reuseInitialRef.current) return false;
    if (initialPagination) return morePagesExist(initialPagination);
    return initialProducts.length >= PRODUCT_FEED_PAGE_SIZE;
  });

  const initialNextPage = (() => {
    if (!reuseInitialRef.current) return 1;
    if (!initialPagination) return initialProducts.length > 0 ? 2 : 0;
    if (initialPagination.nextPage && initialPagination.nextPage > 0) {
      return initialPagination.nextPage;
    }
    return morePagesExist(initialPagination) ? initialPagination.page + 1 : 0;
  })();
  const nextPageRef = useRef<number>(initialNextPage);
  const requestIdRef = useRef(0);
  /** Id of the request currently in flight; 0 when idle. */
  const inFlightRef = useRef(0);
  /** Pages already loaded for the current search/sort, so none is fetched twice. */
  const loadedPagesRef = useRef<Set<number>>(
    new Set(reuseInitialRef.current ? [initialPagination?.page ?? 1] : []),
  );
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const skipFirstFetchRef = useRef(reuseInitialRef.current);
  /** True from a query/sort change until its first page has loaded. */
  const pendingResetRef = useRef(false);

  const loadPage = useCallback(
    async (targetPage: number, replace: boolean) => {
      const requestId = ++requestIdRef.current;
      inFlightRef.current = requestId;
      if (replace) {
        loadedPagesRef.current = new Set();
        setLoading(true);
        setLoadingMore(false);
      } else {
        setLoadingMore(true);
      }
      setError(null);
      setFailedPage(null);

      try {
        const res = await api.getProducts({
          page: targetPage,
          limit: PRODUCT_FEED_PAGE_SIZE,
          search: query || undefined,
          sort,
        });
        if (requestId !== requestIdRef.current) return;

        const page = res.pagination?.page || targetPage;
        const meta: FeedPagination = {
          page,
          limit: res.pagination?.limit ?? PRODUCT_FEED_PAGE_SIZE,
          total: res.pagination?.total ?? res.products.length,
          totalPages: res.pagination?.totalPages ?? 1,
          hasMore: res.pagination?.hasMore,
          nextPage: res.pagination?.nextPage,
        };
        // An empty page means the end of the feed even if the totals disagree.
        const more = morePagesExist(meta) && res.products.length > 0;

        setItems((prev) =>
          replace ? mergeUnique([], res.products) : mergeUnique(prev, res.products),
        );
        setHasMore(more);
        loadedPagesRef.current.add(page);
        nextPageRef.current =
          meta.nextPage && meta.nextPage > 0 ? meta.nextPage : more ? page + 1 : 0;
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(err instanceof Error && err.message ? err.message : 'Could not load products.');
        setFailedPage(targetPage);
        if (replace) setItems([]);
      } finally {
        if (replace) pendingResetRef.current = false;
        if (inFlightRef.current === requestId) {
          inFlightRef.current = 0;
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [query, sort],
  );

  // A new search or tab starts the feed again from the first page. The
  // server-rendered first page is reused on mount instead of re-fetched.
  useEffect(() => {
    if (skipFirstFetchRef.current) {
      skipFirstFetchRef.current = false;
      return;
    }
    // While the new first page is pending, the sentinel must not page through
    // the previous feed with the new query, which would request page 2 before
    // page 1 and briefly append the wrong slice.
    pendingResetRef.current = true;
    const timer = setTimeout(
      () => {
        void loadPage(1, true);
      },
      query ? 300 : 0,
    );
    return () => clearTimeout(timer);
  }, [loadPage, query]);

  const loadMore = useCallback(() => {
    if (!hasMore || error || failedPage !== null || pendingResetRef.current) return;
    // Synchronous guards: state setters are async, so two IntersectionObserver
    // callbacks in the same tick could otherwise start two identical requests.
    if (inFlightRef.current !== 0) return;
    const target = nextPageRef.current;
    if (!target || loadedPagesRef.current.has(target)) return;
    void loadPage(target, false);
  }, [error, failedPage, hasMore, loadPage]);

  const retry = useCallback(() => {
    if (failedPage === null) return;
    void loadPage(failedPage, failedPage <= 1);
  }, [failedPage, loadPage]);

  // Infinite scroll: the sentinel sits just below the grid and the next page is
  // requested when it comes near the viewport.
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || error) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore();
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [error, hasMore, loadMore]);

  return {
    products: items,
    loading,
    loadingMore,
    hasMore,
    error,
    retry,
    loadMore,
    sentinelRef,
  };
}
