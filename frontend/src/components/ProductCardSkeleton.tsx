import React from 'react';

interface ProductCardSkeletonProps {
  /** Mirrors the real card: vertical tile in grid mode, horizontal row in list mode. */
  layout?: 'grid' | 'list';
}

/**
 * Placeholder that occupies the same box as a ProductCard so the grid keeps
 * its height while the next page is in flight and never shifts on swap.
 */
export const ProductCardSkeleton: React.FC<ProductCardSkeletonProps> = ({ layout = 'grid' }) => {
  if (layout === 'list') {
    return (
      <div
        aria-hidden="true"
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 bg-white rounded-2xl p-3.5 border border-neutral-200/80 animate-pulse"
      >
        <div className="w-full sm:w-32 aspect-square rounded-xl bg-neutral-100 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="h-3 w-24 rounded bg-neutral-100" />
          <div className="mt-1.5 h-4 w-3/4 rounded bg-neutral-100" />
          <div className="mt-2 h-3 w-full rounded bg-neutral-100" />
          <div className="mt-2 h-3 w-1/3 rounded bg-neutral-100" />
        </div>
        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100">
          <div className="h-4 w-20 rounded bg-neutral-100" />
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-full bg-neutral-100" />
            <div className="h-9 w-28 rounded-full bg-neutral-100" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="bg-white rounded-2xl p-3 border border-neutral-200/80 animate-pulse"
    >
      <div className="aspect-square rounded-xl bg-neutral-100" />
      <div className="mt-3 h-4 w-3/4 rounded bg-neutral-100" />
      <div className="mt-1 h-4 w-1/3 rounded bg-neutral-100" />
      <div className="mt-1.5 h-3 w-1/2 rounded bg-neutral-100" />
      <div className="mt-3 h-9 w-full rounded-full bg-neutral-100" />
    </div>
  );
};
