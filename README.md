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
assets/js/license.js      local licence check (replace before selling)
assets/js/zip.js          dependency-free ZIP writer (store method)
assets/js/i18n.js         EN + KO copy
assets/js/utils.js        DOM, download, colour helpers
```

## Adding the checkout link

Open `assets/js/config.js` and paste your Polar.sh or Gumroad checkout URL:

```js
PRO_CHECKOUT_URL: 'https://buy.polar.sh/polar_cl_xxxxxxxx',
```

Until it is set, the checkout button shows a “not connected yet” toast and the demo
licence key (`SHIP-DEMO-2026-LIVE`, via **Try a demo key**) unlocks Pro locally so the
whole flow can be reviewed.

### Before selling

`license.js` validates keys by shape only (`SHIP-XXXX-XXXX-XXXX`) and stores the result
in `localStorage`. That is fine for a demo and useless as copy protection. Replace
`isValidKey()` with a Polar licence-key validation call (or a signed key you verify
with WebCrypto) when you wire up real payments.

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
