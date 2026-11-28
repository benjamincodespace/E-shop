import React from 'react';
import { StoreShell } from '@/components/StoreShell';

/**
 * Product and category pages share the storefront shell but deliberately live
 * outside the `(store)` group's streaming loading boundary. Buffering the
 * response until the page resolves is what lets Next return real HTTP status
 * codes — 404 for archived products and 308 for canonical redirects — instead
 * of a streamed 200 with client-side recovery.
 */
export default function CatalogLayout({ children }: { children: React.ReactNode }) {
  return <StoreShell>{children}</StoreShell>;
}
