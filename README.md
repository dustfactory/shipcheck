# ShipCheck — pre-launch OG image, meta tag & favicon kit

A static, zero-backend web app for solo developers: make a launch-ready social card,
copy the `<head>` block, generate a full favicon pack, and see how the link looks on
X, Slack, LinkedIn and KakaoTalk — then download it all as one ZIP.

Everything renders in the browser. Nothing is uploaded, there is no build step, and
the whole thing deploys to Cloudflare Pages or GitHub Pages for $0.

## Run it

```bash
cd projects/shipcheck
python3 -m http.server 8000
# open http://localhost:8000
```

Any static host works. ES modules need to be served over HTTP (not `file://`).

## Deploy

- **Cloudflare Pages** — create a project, set the build command to none, output
  directory to the folder containing `index.html`.
- **GitHub Pages** — push the folder contents to the repo root (or `/docs`) and enable
  Pages; add `.nojekyll` if you keep `assets/` as-is.

No environment variables, no functions, no KV.

## Files

```
index.html                all sections + the Pro modal
og-image.png              ShipCheck's own 1200×630 card (drawn with Minimal Dark)
favicon-16x16.png         favicon-32x32.png   apple-touch-icon.png
icon-192.png  icon-512.png                    brand mark at every size
site.webmanifest          installable manifest for the same icons
robots.txt  sitemap.xml   own SEO files, same shape the app generates
assets/css/styles.css     design system, dark + light themes
assets/js/app.js          wiring: state, events, exports
assets/js/config.js       PRO_CHECKOUT_URL, price, licence pattern  ← edit this
assets/js/og-templates.js 7 canvas templates (1200×630 coordinate space)
assets/js/canvas-kit.js   typography / wrapping / fitting helpers
assets/js/meta-generator.js  <head> HTML, robots.txt, sitemap.xml
assets/js/favicon.js      icon rendering + web manifest + <head> snippet
assets/js/social.js       X / Slack / LinkedIn / KakaoTalk cards
assets/js/license.js      demo key + Gumroad licence verification
assets/js/zip.js          dependency-free ZIP writer (store method)
assets/js/i18n.js         EN + KO copy
assets/js/utils.js        DOM, download, colour helpers
```

## Checkout link and licence keys

The Pro Pack is sold on Gumroad (`https://doyoukim.gumroad.com/l/shipcheck-pro`).
`assets/js/config.js` holds the three values that connect the sale:

```js
PRO_CHECKOUT_URL: 'https://doyoukim.gumroad.com/l/shipcheck-pro',
GUMROAD_PRODUCT_ID: 'vbegxEi04vIdg_uDsf1L-A==',
GUMROAD_VERIFY_URL: 'https://api.gumroad.com/v2/licenses/verify',
```

With `PRO_CHECKOUT_URL` set, **Get the Pro Pack** opens the Gumroad page in a new
tab. While it is empty, the button shows a “not connected yet” toast instead.

### How a key is checked

- The demo key (`SHIP-DEMO-2026-LIVE`, via **Try a demo key**) unlocks Pro locally
  with no network call, so the whole flow can be reviewed without a purchase.
- A real key (four groups of eight, as Gumroad issues them) is POSTed to
  `api.gumroad.com/v2/licenses/verify` with the product id. Pro opens only when
  Gumroad answers `success: true` for a sale that is not refunded, disputed or
  charged back. Gumroad replies to an unknown key with HTTP 404 and
  `{success: false}` inside the body, so the body decides, not the status code.
- The verified key is remembered in `localStorage`, so a reload does not call
  Gumroad again. The check is client-side: it stops casual sharing of a key, not a
  determined one. For stronger protection, verify server-side at download time.
- Errors are shown in place (and as a toast): wrong shape, unknown key, refunded
  purchase, or no connection to Gumroad.

### Gumroad product settings this depends on

- **Generate a unique license key per sale** must be on for the product, or buyers
  never receive a key.
- The product must be published (`This product is not currently for sale` means no
  one can buy yet), and the Gumroad account needs its payout/tax details filled in.

## Free vs Pro

| | Free | Pro ($9 lifetime) |
|---|---|---|
| OG templates | Minimal Dark | all 7 |
| OG download | PNG of the standard template | any template, 1200×630 |
| Batch export | — | all 7 variants as ZIP |
| Meta tags, robots.txt, sitemap.xml | copy + download | same |
| Favicons | click any size to save | full pack ZIP + manifest |
| Full kit ZIP | — | `shipcheck-kit.zip` |

## Notes

- Fonts come from Google Fonts (Inter, JetBrains Mono, Instrument Serif). Remove the
  `<link>` in `index.html` to go fully offline; the CSS falls back to system faces.
- Social cards approximate each platform’s unfurl; real cards depend on their crawlers
  and cache.
- The bundle ZIP uses the *store* method (no deflate) — PNGs are already compressed, so
  the size is within a few percent of a deflated archive, and there is no dependency.
