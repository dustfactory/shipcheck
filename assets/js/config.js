/* ShipCheck — single place for the knobs you may want to change. */

export const CONFIG = {
  /* ── Monetization ──────────────────────────────────────────────
     The Pro Pack is sold on Gumroad. PRO_CHECKOUT_URL is the product
     page buyers land on; while it is empty the checkout button shows a
     friendly "coming soon" toast and the demo license keeps working, so
     nothing breaks in a demo. */
  PRO_CHECKOUT_URL: 'https://doyoukim.gumroad.com/l/shipcheck-pro',
  PRO_PRICE: '$9',

  /* Gumroad license verification. Every sale gets a key like
     A1B2C3D4-E5F6G7H8-I9J0K1L2-M3N4O5P6; we check it against Gumroad's
     public API instead of trusting a local pattern. */
  GUMROAD_PRODUCT_ID: 'vbegxEi04vIdg_uDsf1L-A==',
  GUMROAD_VERIFY_URL: 'https://api.gumroad.com/v2/licenses/verify',

  /* The demo key unlocks the preview with no payment, for screenshots
     and for anyone who wants to look before buying. */
  LICENSE_PATTERN: /^SHIP-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i,
  DEMO_LICENSE: 'SHIP-DEMO-2026-LIVE',

  /* Shape of a real Gumroad license key: four groups of eight. */
  GUMROAD_LICENSE_PATTERN: /^[A-Z0-9]{8}(-[A-Z0-9]{8}){3}$/i,

  STORAGE_KEY: 'shipcheck.mvp.v1',

  OG: { width: 1200, height: 630 },
  FAVICON_SIZES: [16, 32, 180, 192, 512],

  /* Files included in the one-click ZIP. */
  BUNDLE_META_FILES: ['meta.html', 'robots.txt', 'sitemap.xml', 'site.webmanifest'],
};
