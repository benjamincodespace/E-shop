import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CategoryLanding } from '@/features/products/components/CategoryLanding';
import {
  fetchServerCategories,
  fetchServerCategoryPage,
  getSiteOrigin,
} from '@/features/products/services/catalog.service';
import { categoryJsonLd, categoryPath, deriveCategorySeo } from '@/lib/seo';
import { SITE } from '@/config/site';
import { JsonLd } from '@/components/JsonLd';
import type { Category } from '@/types/store';

// Next requires a literal here; keep it in sync with SITE.catalogRevalidateSeconds.
export const revalidate = 30;

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

function labelFromSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

async function loadCategory(slug: string): Promise<{
  category: Category;
  categories: Category[];
  products: Awaited<ReturnType<typeof fetchServerCategoryPage>>;
} | null> {
  const categories = await fetchServerCategories();
  const found = categories.find((item) => item.slug === slug);
  const page = await fetchServerCategoryPage(slug, 1);

  // The catalogue API failing must not turn every category into a 404.
  if (!found && categories.length > 0) return null;
  if (!found && categories.length === 0 && page.products.length === 0) return null;

  const category: Category = found ?? {
    id: slug,
    name: labelFromSlug(slug),
    slug,
    description: '',
    productCount: page.pagination.total,
    createdAt: new Date().toISOString(),
  };

  return { category, categories, products: page };
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadCategory(slug);
  if (!data) return { title: 'Category not found', robots: { index: false, follow: true } };

  const { category, products } = data;
  const seo = deriveCategorySeo({
    ...category,
    productCount: category.productCount ?? products.pagination.total,
  });
  const canonical = categoryPath(category.slug);
  const origin = getSiteOrigin();

  return {
    title: { absolute: seo.title },
    description: seo.description,
    keywords: [
      `${category.name} Rwanda`,
      `buy ${category.name.toLowerCase()} online Rwanda`,
      `${category.name.toLowerCase()} prices in Rwanda`,
      `${category.name} Kigali`,
    ],
    alternates: { canonical },
    openGraph: {
      type: 'website',
      siteName: 'E-shop',
      title: seo.title,
      description: seo.description,
      url: `${origin}${canonical}`,
      locale: 'en_RW',
      images: [
        {
          url: SITE.shareImage,
          width: SITE.shareImageWidth,
          height: SITE.shareImageHeight,
          alt: `${category.name} products at ${SITE.name}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.title,
      description: seo.description,
      images: [SITE.shareImage],
    },
    robots: { index: true, follow: true },
    other: {
      'product:category': category.name,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const data = await loadCategory(slug);
  if (!data) notFound();

  const { category, categories, products } = data;
  const total = category.productCount ?? products.pagination.total;
  const totalPages = Math.max(1, products.pagination.totalPages);

  return (
    <>
      <JsonLd
        data={categoryJsonLd(
          { ...category, productCount: total },
          products.products,
          1,
          totalPages,
        )}
      />
      <CategoryLanding
        category={{ ...category, productCount: total }}
        products={products.products}
        page={1}
        totalPages={totalPages}
        total={total}
        categories={categories}
      />
    </>
  );
}
