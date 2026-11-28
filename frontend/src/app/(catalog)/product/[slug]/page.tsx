import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductDetailView } from '@/features/products/components/ProductDetailView';
import { fetchServerProductResult, getSiteOrigin } from '@/features/products/services/catalog.service';
import { JsonLd } from '@/components/JsonLd';
import {
  absoluteUrl,
  deriveProductSeo,
  productJsonLd,
  productPath,
  productPriceLabel,
} from '@/lib/seo';

export const revalidate = 30;

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await fetchServerProductResult(slug);
  const origin = getSiteOrigin();

  if (result.status !== 'ok') {
    return {
      title: 'Product not found',
      description: 'This product is no longer listed on E-shop.',
      alternates: { canonical: productPath(slug) },
      robots: { index: false, follow: true },
    };
  }

  const product = result.product;
  const seo = deriveProductSeo(product);
  const canonical = productPath(product.slug);
  const primaryImage = absoluteUrl(product.images[0] || '/images/hero_monochrome_tee_1795513062252.jpg');

  return {
    title: { absolute: seo.title },
    description: seo.description,
    keywords: seo.keywords,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      siteName: 'E-shop',
      title: seo.title,
      description: seo.description,
      url: `${origin}${canonical}`,
      locale: 'en_RW',
      images: product.images.map((image) => ({ url: absoluteUrl(image), alt: product.name })),
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.title,
      description: seo.description,
      images: [primaryImage],
    },
    other: {
      'product:price:amount': productPriceLabel(product),
      'product:availability': product.stock > 0 ? 'in stock' : 'out of stock',
      'product:category': product.categoryName,
    },
    robots: { index: true, follow: true },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const result = await fetchServerProductResult(slug);

  // A deleted or unpublished product is a real 404 so it drops out of the index.
  if (result.status === 'not-found') notFound();

  const product = result.status === 'ok' ? result.product : null;
  const reviews = result.status === 'ok' ? result.reviews : [];

  return (
    <>
      {product && <JsonLd data={productJsonLd(product, reviews)} />}
      <ProductDetailView
        slug={slug}
        initialProduct={product}
        initialReviews={reviews}
        initialRatingSummary={result.status === 'ok' ? result.ratingSummary : undefined}
      />
    </>
  );
}
