/**
 * Central site configuration for b2b-Astro-builder.
 * Replace starter values with verified site settings before launch.
 */
export const siteConfig = {
  siteId: 'northport-supply-en',
  siteUrl: 'https://northport-supply.com',
  /**
   * Pre-launch kill-switch: keep false until real content is verified and launch is approved.
   * When false, /robots.txt outputs "User-agent: *\nDisallow: /".
   */
  allowIndexing: false,

  // Multilingual state machine: switcher stays hidden when publishedLocales.length <= 1
  defaultLocale: 'en',
  publishedLocales: ['en'],
  plannedLocales: [], // e.g. ['de', 'es']

  // Media mode: 'local' (bundled in src/assets/) or 'r2' (shared cluster custom domain, never r2.dev)
  media: {
    mode: 'local',
    r2BaseUrl: '', // e.g. 'https://media.northport-supply.com'
  },

  // Inquiry pipeline (Cloudflare Worker -> D1 first -> Resend email + optional drawing attachments)
  inquiry: {
    enabled: true,
    endpoint: '/api/inquiry',
    maxAttachmentMb: 10,
    maxFiles: 5,
    // Public Cloudflare Turnstile Site Key (use test key 1x00000000000000000000AA for local preview only)
    turnstileSiteKey: '',
  },

  // Optional Tidio Live Chat (never blocks build; public key only)
  tidio: {
    enabled: false,
    publicKey: '',
    excludePaths: ['/thank-you/', '/404.html'],
  },

  // Analytics & GDPR Cookie Consent Mode v2
  analytics: {
    ga4Id: '', // e.g. 'G-XXXXXXXXXX'
    gtmId: '', // e.g. 'GTM-XXXXXXX'
  },
  cookieConsent: {
    enabled: true,
    alwaysShow: false, // true = show banner even before GA4/GTM IDs are configured
    revision: 1,
    expiryDays: 180,
  },
};

export default siteConfig;
