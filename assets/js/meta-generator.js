/* Builds copy-ready <head> HTML, robots.txt and sitemap.xml from the form. */

const esc = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

export function normalizeUrl(input) {
  let url = String(input || '').trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  try {
    const u = new URL(url);
    u.hash = '';
    return `${u.origin}${u.pathname.replace(/\/+$/, '')}`;
  } catch {
    return '';
  }
}

export function resolveAsset(base, path) {
  const p = String(path || '').trim();
  if (!p) return '';
  if (/^https?:\/\//i.test(p)) return p;
  if (!base) return p;
  return `${base}${p.startsWith('/') ? '' : '/'}${p}`;
}

export function domainOf(url) {
  const norm = normalizeUrl(url);
  if (!norm) return '';
  try { return new URL(norm).host; } catch { return ''; }
}

function cleanHandle(input) {
  const raw = String(input || '').trim().replace(/\s+/g, '');
  if (!raw) return '';
  return raw.startsWith('@') ? raw : `@${raw}`;
}

/**
 * @param {object} input
 * @returns {{html:string, robots:string, sitemap:string, image:string, url:string, locale:string}}
 */
export function buildMeta(input) {
  const url = normalizeUrl(input.url);
  const title = String(input.title || '').trim() || 'Your site';
  const description = String(input.description || '').trim();
  const handle = cleanHandle(input.handle);
  const theme = String(input.theme || '#08090B').trim();
  const robots = String(input.robots || 'index, follow').trim();
  const image = resolveAsset(url, input.image || '/og-image.png');
  const locale = input.locale === 'ko' ? 'ko_KR' : 'en_US';
  const imageAlt = description || title;
  const noindex = robots.includes('noindex');

  const jsonld = (() => {
    const type = input.jsonld || 'SoftwareApplication';
    if (type === 'none') return '';
    const base = {
      '@context': 'https://schema.org',
      '@type': type,
      name: title,
      url: url || 'https://example.com',
    };
    if (description) base.description = description;
    if (type === 'SoftwareApplication') {
      base.applicationCategory = 'DeveloperApplication';
      base.operatingSystem = 'Any (web)';
      base.offers = { '@type': 'Offer', price: '0', priceCurrency: 'USD' };
    }
    return `<script type="application/ld+json">
${JSON.stringify(base, null, 2).replace(/<\//g, '<\\/')}
<\/script>`;
  })();

  const html = `<!-- Primary meta tags -->
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${esc(robots)}">
<meta name="theme-color" content="${esc(theme)}">
${url ? `<link rel="canonical" href="${esc(url)}">` : '<!-- Add a site URL to emit <link rel="canonical"> -->'}

<!-- Open Graph -->
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(title)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${url ? `<meta property="og:url" content="${esc(url)}">` : ''}
${image ? `<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(imageAlt)}">` : ''}
<meta property="og:locale" content="${locale}">

<!-- X / Twitter -->
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
${handle ? `<meta name="twitter:site" content="${esc(handle)}">
<meta name="twitter:creator" content="${esc(handle)}">` : ''}
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
${image ? `<meta name="twitter:image" content="${esc(image)}">
<meta name="twitter:image:alt" content="${esc(imageAlt)}">` : ''}
${jsonld ? `\n<!-- Structured data -->\n${jsonld}` : ''}`;

  const robotsTxt = noindex
    ? `# ${title} — intentionally excluded while in pre-launch
User-agent: *
Disallow: /
${url ? `\nSitemap: ${url}/sitemap.xml` : ''}`
    : `# ${title}
User-agent: *
Allow: /
${url ? `\nSitemap: ${url}/sitemap.xml` : ''}`;

  const today = new Date().toISOString().slice(0, 10);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${esc(url || 'https://example.com')}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;

  return { html, robots: robotsTxt, sitemap, image, url, locale };
}
