/* ShipCheck — single place for the knobs you may want to change. */

export const CONFIG = {
  /* ── Monetization ──────────────────────────────────────────────
     Paste your Polar.sh or Gumroad checkout link below. While it is
     empty, the checkout button shows a friendly "coming soon" toast
     and the demo license keeps working, so nothing breaks in a demo. */
  PRO_CHECKOUT_URL: '', // e.g. 'https://buy.polar.sh/polar_cl_xxxxxxxx'
  PRO_PRICE: '$9',

  /* License keys are validated locally in this MVP (no server).
     Production: replace isValidKey() in license.js with a signed
     key check or a Polar license-key API call. */
  LICENSE_PATTERN: /^SHIP-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i,
  DEMO_LICENSE: 'SHIP-DEMO-2026-LIVE',

  STORAGE_KEY: 'shipcheck.mvp.v1',

  OG: { width: 1200, height: 630 },
  FAVICON_SIZES: [16, 32, 180, 192, 512],

  /* Files included in the one-click ZIP. */
  BUNDLE_META_FILES: ['meta.html', 'robots.txt', 'sitemap.xml', 'site.webmanifest'],
};
