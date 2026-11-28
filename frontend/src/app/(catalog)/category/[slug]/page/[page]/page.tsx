import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { CategoryLanding } from '@/features/products/components/CategoryLanding';
import {
  fetchServerCategories,
  fetchServerCategoryPage,
  getSiteOrigin,
} from '@/features/products/services/catalog.service';
import { CATEGORY_PAGE_SIZE, categoryJsonLd, categoryPagePath, categoryPath, deriveCategorySeo } from '@/lib/seo';
import { SITE } from '@/config/site';
import { JsonLd } from '@/components/JsonLd';
import type { Category } from '@/types/store';

export const revalidate = 30;

interface CategoryPageNumberProps {
  params: Promise<{ slug: string; page: string }>;
}

function parsePage(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page > 0 ? page : null;
}

async function loadCategory(slug: string) {
  const categories = await fetchServerCategories();
  return { categories, found: categories.find((item) => item.slug === slug) };
}

export async function generateMetadata({ params }: CategoryPageNumberProps): Promise<Metadata> {
  const { slug, page: rawPage } = await params;
  const page = parsePage(rawPage);
  if (!page) return { title: 'Page not found', robots: { index: false, follow: false } };

  const { categories, found } = await loadCategory(slug);
  if (!found) return { title: 'Category not found', robots: { index: false, follow: true } };

  const products = await fetchServerCategoryPage(slug, page);
  const total = found.productCount ?? products.pagination.total;
  const totalPages = Math.max(1, products.pagination.totalPages);
  if (page > totalPages) return { title: 'Page not found', robots: { index: false, follow: false } };

  const seo = deriveCategorySeo({ ...found, productCount: total });
  const canonical = categoryPagePath(found.slug, page);
  const origin = getSiteOrigin();

  return {
    title: { absolute: `${seo.heading} — page ${page} | E-shop` },
    description: `${seo.description} Page ${page} of ${totalPages}.`,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      siteName: 'E-shop',
      title: `${seo.heading} — page ${page}`,
      description: seo.description,
      url: `${origin}${canonical}`,
      locale: 'en_RW',
      images: [
        {
          url: SITE.shareImage,
          width: SITE.shareImageWidth,
          height: SITE.shareImageHeight,
          alt: `${found.name} products at ${SITE.name}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${seo.heading} — page ${page}`,
      description: seo.description,
      images: [SITE.shareImage],
    },
    robots: { index: true, follow: true },
  };
}

export default async function CategoryPageNumber({ params }: CategoryPageNumberProps) {
  const { slug, page: rawPage } = await params;
  const page = parsePage(rawPage);
  if (!page) notFound();

  // One canonical URL per page; page one lives at the category root.
  if (page === 1) permanentRedirect(categoryPath(slug));

  const categories = await fetchServerCategories();
  const found = categories.find((item) => item.slug === slug);
  if (!found) notFound();

  const result = await fetchServerCategoryPage(slug, page);
  const totalPages = Math.max(1, result.pagination.totalPages);
  // Requests beyond the last page are 404s rather than duplicate empty pages.
  if (page > totalPages) notFound();

  const total = found.productCount ?? result.pagination.total;
  const category: Category = { ...found, productCount: total };

  return (
    <>
      <JsonLd data={categoryJsonLd(category, result.products, page, totalPages)} />
      <CategoryLanding
        category={category}
        products={result.products}
        page={page}
        totalPages={totalPages}
        total={total}
        categories={categories}
      />
      <span className="sr-only">
        Page {page} of {totalPages} shows {CATEGORY_PAGE_SIZE} products at a time.
      </span>
    </>
  );
}
