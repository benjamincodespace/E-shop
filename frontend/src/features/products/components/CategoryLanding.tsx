import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, SlidersHorizontal } from 'lucide-react';
import type { Category, Product } from '@/types/store';
import { ProductCard } from '@/features/products/components/ProductCard';
import {
  CATEGORY_PAGE_SIZE,
  categoryPagePath,
  categoryPath,
  deriveCategorySeo,
} from '@/lib/seo';

interface CategoryLandingProps {
  category: Category;
  products: Product[];
  page: number;
  totalPages: number;
  total: number;
  categories: Category[];
}

function pageWindow(page: number, totalPages: number): number[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const start = Math.max(2, Math.min(page - 1, totalPages - 3));
  return [1, ...Array.from({ length: 3 }, (_, index) => start + index), totalPages];
}

/**
 * Server-rendered category landing page: every product is a real HTML link and
 * every page of the category has its own crawlable URL, so search engines can
 * walk the whole category without scrolling or running JavaScript.
 */
export const CategoryLanding: React.FC<CategoryLandingProps> = ({
  category,
  products,
  page,
  totalPages,
  total,
  categories,
}) => {
  const seo = deriveCategorySeo(category);
  const pages = pageWindow(page, totalPages);
  const otherCategories = categories.filter((item) => item.slug !== category.slug).slice(0, 8);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-neutral-500">
        <Link href="/" className="hover:text-neutral-950 font-medium">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/catalog" className="hover:text-neutral-950">
          Catalogue
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-neutral-900 font-medium">{category.name}</span>
      </nav>

      <header className="mt-4 max-w-3xl">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950 tracking-tight">
          {seo.heading}
        </h1>
        <p className="mt-2 text-sm text-neutral-600 leading-relaxed">{seo.intro}</p>
        <p className="mt-2 text-xs text-neutral-500 tabular-nums">
          {total} product{total === 1 ? '' : 's'}
          {totalPages > 1 ? ` · page ${page} of ${totalPages}` : ''}
        </p>
      </header>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link
          href={`/catalog?category=${encodeURIComponent(category.slug)}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-950"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filter and sort {category.name.toLowerCase()}</span>
        </Link>
        <Link
          href="/catalog"
          className="text-xs font-semibold text-neutral-700 hover:text-neutral-950"
        >
          All categories
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="mt-6 bg-neutral-50 border border-neutral-200/80 rounded-2xl p-10 text-center">
          <h2 className="font-display text-lg font-bold text-neutral-950">
            No {category.name.toLowerCase()} products are listed right now
          </h2>
          <p className="mt-1.5 text-xs text-neutral-500">
            New stock is added regularly. Browse the full catalogue in the meantime.
          </p>
          <Link
            href="/catalog"
            className="mt-5 inline-flex px-5 py-2.5 rounded-full bg-neutral-950 text-white text-xs font-semibold"
          >
            Browse all products
          </Link>
        </div>
      ) : (
        <section aria-label={`${category.name} products`} className="mt-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} layout="grid" />
            ))}
          </div>
        </section>
      )}

      {totalPages > 1 && (
        <nav
          aria-label={`${category.name} pages`}
          className="mt-8 flex flex-wrap items-center justify-center gap-2"
        >
          {page > 1 ? (
            <Link
              href={categoryPagePath(category.slug, page - 1)}
              rel="prev"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-950"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous
            </Link>
          ) : null}

          {pages.map((pageNumber, index) => {
            const previous = pages[index - 1];
            const gap = previous !== undefined && pageNumber - previous > 1;
            return (
              <React.Fragment key={pageNumber}>
                {gap ? <span className="px-1 text-xs text-neutral-400">…</span> : null}
                <Link
                  href={categoryPagePath(category.slug, pageNumber)}
                  aria-current={pageNumber === page ? 'page' : undefined}
                  className={`min-w-9 h-9 px-2 inline-flex items-center justify-center rounded-full text-xs font-semibold border ${
                    pageNumber === page
                      ? 'bg-neutral-950 text-white border-neutral-950'
                      : 'border-neutral-200 text-neutral-800 hover:border-neutral-950'
                  }`}
                >
                  {pageNumber}
                </Link>
              </React.Fragment>
            );
          })}

          {page < totalPages ? (
            <Link
              href={categoryPagePath(category.slug, page + 1)}
              rel="next"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-950"
            >
              Next
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : null}
        </nav>
      )}

      {otherCategories.length > 0 && (
        <section aria-labelledby="other-departments" className="mt-10 border-t border-neutral-200 pt-6">
          <h2 id="other-departments" className="font-display text-sm font-bold text-neutral-950">
            Other departments
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {otherCategories.map((item) => (
              <Link
                key={item.id}
                href={categoryPath(item.slug)}
                className="px-3 py-1.5 rounded-full border border-neutral-200 text-xs font-medium text-neutral-700 hover:border-neutral-950 hover:text-neutral-950"
              >
                {item.name}
              </Link>
            ))}
          </div>
          <p className="mt-4 text-xs text-neutral-500 leading-relaxed">
            E-shop lists {categories.length} departments online in Rwanda. Prices can be viewed in
            Rwandan francs (RWF) and other currencies, and every order is placed with a registered
            seller account.
          </p>
        </section>
      )}

      <span className="sr-only">
        {products.length} of {total} {category.name.toLowerCase()} products on page {page} of{' '}
        {Math.max(totalPages, 1)}. Each product links to its own page.
      </span>
      <p className="sr-only">Products per page: {CATEGORY_PAGE_SIZE}</p>
    </div>
  );
};
