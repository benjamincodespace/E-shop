import type { Metadata } from 'next';
import { CatalogView } from '@/features/products/components/CatalogView';
import { fetchServerCategories, fetchServerProducts } from '@/features/products/services/catalog.service';
import { SITE } from '@/config/site';

export const revalidate = 30;

interface CatalogPageProps {
  searchParams: Promise<{ category?: string; search?: string; sort?: string; priceRange?: string }>;
}

export async function generateMetadata({ searchParams }: CatalogPageProps): Promise<Metadata> {
  const params = await searchParams;
  const filtered = Boolean(params.search || params.category || params.sort || params.priceRange);

  return {
    title: { absolute: 'Shop All Products — Buy Online in Rwanda | E-shop' },
    description:
      'Browse electronics, clothes, food and more by department on E-shop. Compare Rwandan franc prices, filter by rating and order online in Rwanda.',
    // Filtered and sorted views are the same catalogue: one canonical URL, and
    // noindex so thousands of near-duplicate URLs never enter the index.
    alternates: { canonical: '/catalog' },
    robots: filtered ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: 'website',
      siteName: 'E-shop',
      title: 'Shop All Products — Buy Online in Rwanda',
      description: 'Browse electronics, clothes, food and more by department on E-shop.',
      url: '/catalog',
      locale: 'en_RW',
      images: [
        {
          url: SITE.shareImage,
          width: SITE.shareImageWidth,
          height: SITE.shareImageHeight,
          alt: `${SITE.name} catalogue`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Shop All Products — Buy Online in Rwanda',
      description: 'Browse electronics, clothes, food and more by department on E-shop.',
      images: [SITE.shareImage],
    },
  };
}

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const params = await searchParams;
  const [categories, products] = await Promise.all([
    fetchServerCategories(),
    fetchServerProducts(100),
  ]);

  return (
    <CatalogView
      initialCategory={params.category}
      initialSearch={params.search}
      initialCategories={categories}
      initialProducts={products}
    />
  );
}
