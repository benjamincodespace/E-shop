import type { Metadata } from 'next';
import { FavoritesView } from '@/components/FavoritesView';

export const metadata: Metadata = {
  title: 'Saved Favorites',
  description: 'Your saved products on E-shop.',
  robots: { index: false, follow: false },
};

export default function FavoritesPage() {
  return <FavoritesView />;
}
