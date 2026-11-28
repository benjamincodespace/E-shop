/**
 * Single source of truth for storefront identity and shop-wide defaults.
 * Brand copy used in metadata, structured data and the shared shell reads from
 * here instead of being repeated across components.
 */
export const SITE = {
  name: 'E-shop',
  tagline: 'Electronics, clothes & food',
  title: 'E-shop — Online Shopping in Rwanda | Electronics, Clothes & Food',
  description:
    'Shop electronics, clothes, food and more online in Rwanda. Compare prices in Rwandan francs (RWF), read verified customer reviews and order from sellers on E-shop.',
  organizationDescription:
    'E-shop is an online marketplace where sellers in Rwanda list electronics, clothing, food and other everyday products, and shoppers compare prices and order online.',
  keywords: [
    'online shopping Rwanda',
    'buy products online in Rwanda',
    'electronics shop Kigali',
    'clothes online Rwanda',
    'food online Rwanda',
    'product prices in Rwanda',
    'Kigali online marketplace',
    'kugura ibintu kuri interineti',
    'ibiciro mu Rwanda',
  ],
  /** Default social / OpenGraph share image inside `public/`. */
  shareImage: '/images/hero_monochrome_tee_1795513062252.jpg',
  supportEmail: 'support@eshopall.studio',
  defaultCurrency: 'USD',
  defaultLanguage: 'en',
  /** Market the storefront and its copy are written for. */
  market: {
    country: 'Rwanda',
    countryCode: 'RW',
    city: 'Kigali',
    currency: 'RWF',
    currencyName: 'Rwandan franc',
    languages: ['en', 'rw'],
  },
  /** Free-shipping threshold and flat fee, both expressed in the USD base. */
  freeShippingThresholdUsd: 50,
  standardShippingFeeUsd: 6,
  /** ISR window for catalogue reads. */
  catalogRevalidateSeconds: 30,
} as const;

export type SiteConfig = typeof SITE;
