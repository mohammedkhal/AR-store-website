/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public site origin, without a trailing slash. */
  readonly VITE_SITE_URL?: string;
  /** Reservation WhatsApp number in international format, digits only (9627XXXXXXXX). */
  readonly VITE_BUSINESS_WHATSAPP?: string;
  /** Full URL of the brand's Instagram profile. */
  readonly VITE_INSTAGRAM_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** ISO time of the build. Injected by Vite; see vite.config.ts. */
declare const __BUILD_TIME__: string;
