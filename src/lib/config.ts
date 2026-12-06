const DEFAULT_SITE_URL = 'https://ar-store-website.pages.dev';

/** Public runtime configuration. Everything here ships to the browser: never put secrets in it. */
export const config = {
  siteUrl: (import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, ''),
  businessWhatsApp: import.meta.env.VITE_BUSINESS_WHATSAPP ?? '',
  instagramUrl: import.meta.env.VITE_INSTAGRAM_URL ?? '',
} as const;

export const isWhatsAppConfigured = (): boolean => config.businessWhatsApp.length > 0;
